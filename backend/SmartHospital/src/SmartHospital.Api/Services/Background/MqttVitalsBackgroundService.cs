using System.Buffers;
using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.SignalR;
using MQTTnet;
using MQTTnet.Packets;
using SmartHospital.Api.Data;
using SmartHospital.Api.Hubs;
using SmartHospital.Api.Models.Domain;

namespace SmartHospital.Api.Services.Background;

public class MqttVitalsBackgroundService : BackgroundService
{
    private readonly IHubContext<VitalsHub> _hubContext;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<MqttVitalsBackgroundService> _logger;
    private readonly IConfiguration _config;
    
    // Track last saved timestamp per patient for smart throttling (save every 30s)
    private readonly ConcurrentDictionary<int, DateTime> _lastSavedTimestamps = new();

    public class MqttVitalsMessage
    {
        [JsonPropertyName("patientId")]
        public int PatientId { get; set; } = 1;

        [JsonPropertyName("roomId")]
        public string? RoomId { get; set; }

        [JsonPropertyName("heartRate")]
        public int HeartRate { get; set; }

        [JsonPropertyName("spO2")]
        public int SpO2 { get; set; }

        [JsonPropertyName("temperature")]
        public float Temperature { get; set; }

        [JsonPropertyName("glucose")]
        public float? Glucose { get; set; }

        [JsonPropertyName("ecgPattern")]
        public string? EcgPattern { get; set; }
    }

    public class MqttEcgMessage
    {
        [JsonPropertyName("patientId")]
        public int PatientId { get; set; } = 1;

        [JsonPropertyName("samples")]
        public List<int> Samples { get; set; } = new();
    }

    public MqttVitalsBackgroundService(
        IHubContext<VitalsHub> hubContext,
        IServiceScopeFactory scopeFactory,
        ILogger<MqttVitalsBackgroundService> logger,
        IConfiguration config)
    {
        _hubContext = hubContext;
        _scopeFactory = scopeFactory;
        _logger = logger;
        _config = config;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        string host = _config["Mqtt:Host"] ?? "localhost";
        int port = int.TryParse(_config["Mqtt:Port"], out var p) ? p : 1883;

        var factory = new MqttClientFactory();
        var client = factory.CreateMqttClient();

        var options = new MqttClientOptionsBuilder()
            .WithTcpServer(host, port)
            .WithClientId($"SmartHospital_Backend_{Guid.NewGuid():N}")
            .WithCleanSession()
            .Build();

        client.ApplicationMessageReceivedAsync += async e =>
        {
            try
            {
                string topic = e.ApplicationMessage.Topic;
                string json = Encoding.UTF8.GetString(e.ApplicationMessage.Payload.ToArray());

                if (topic.EndsWith("/vitals", StringComparison.OrdinalIgnoreCase))
                {
                    await HandleVitalsMessageAsync(json);
                }
                else if (topic.EndsWith("/ecg", StringComparison.OrdinalIgnoreCase))
                {
                    await HandleEcgMessageAsync(json);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing incoming MQTT message on topic {Topic}", e.ApplicationMessage.Topic);
            }
        };

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!client.IsConnected)
                {
                    _logger.LogInformation("Connecting to MQTT Broker at {Host}:{Port}...", host, port);
                    await client.ConnectAsync(options, stoppingToken);
                    _logger.LogInformation("Successfully connected to MQTT Broker. Subscribing to hospital topics...");

                    await client.SubscribeAsync("hospital/+/vitals", cancellationToken: stoppingToken);
                    await client.SubscribeAsync("hospital/+/ecg", cancellationToken: stoppingToken);
                    _logger.LogInformation("Subscribed to 'hospital/+/vitals' and 'hospital/+/ecg'");
                }

                // Check connection health every 5 seconds
                await Task.Delay(5000, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning("MQTT Broker not reachable ({Message}). Retrying in 5 seconds...", ex.Message);
                await Task.Delay(5000, stoppingToken);
            }
        }

        if (client.IsConnected)
        {
            await client.DisconnectAsync(cancellationToken: CancellationToken.None);
        }
    }

    private async Task HandleVitalsMessageAsync(string json)
    {
        var vitals = JsonSerializer.Deserialize<MqttVitalsMessage>(json);
        if (vitals == null) return;

        // 1. Evaluate Critical Thresholds
        bool isCritical = false;
        string criticalReason = "Normal";

        if (vitals.HeartRate > 0 && vitals.HeartRate < 50)
        {
            isCritical = true;
            criticalReason = "Bradycardia (Critical Low HR)";
        }
        else if (vitals.HeartRate > 120)
        {
            isCritical = true;
            criticalReason = "Tachycardia (Critical High HR)";
        }
        else if (vitals.SpO2 > 0 && vitals.SpO2 < 90)
        {
            isCritical = true;
            criticalReason = "Hypoxia (Critical Low SpO2)";
        }
        else if (vitals.Temperature > 38.5f)
        {
            isCritical = true;
            criticalReason = "Hyperthermia (High Fever)";
        }
        else if (vitals.Temperature > 0 && vitals.Temperature < 35.5f)
        {
            isCritical = true;
            criticalReason = "Hypothermia (Low Temp)";
        }
        else if (vitals.Glucose.HasValue && vitals.Glucose.Value > 0 && vitals.Glucose.Value < 70)
        {
            isCritical = true;
            criticalReason = "Severe Hypoglycemia";
        }
        else if (vitals.Glucose.HasValue && vitals.Glucose.Value > 250)
        {
            isCritical = true;
            criticalReason = "Severe Hyperglycemia";
        }

        string ecgPattern = vitals.EcgPattern ?? criticalReason;

        // 2. Broadcast immediately via SignalR (every 1 second)
        var signalRPayload = new
        {
            patientId = vitals.PatientId,
            roomId = vitals.RoomId ?? vitals.PatientId.ToString(),
            heartRate = vitals.HeartRate,
            spO2 = vitals.SpO2,
            oxygenLevel = vitals.SpO2, // backwards compatibility
            temperature = vitals.Temperature,
            glucose = vitals.Glucose,
            ecgPattern = ecgPattern,
            isCritical = isCritical,
            timestamp = DateTime.UtcNow
        };

        await _hubContext.Clients.All.SendAsync("ReceiveVitals", signalRPayload);

        // 3. Smart Throttling for Database persistence (Save every 30s OR immediately if critical)
        DateTime now = DateTime.UtcNow;
        bool hasPrevious = _lastSavedTimestamps.TryGetValue(vitals.PatientId, out var lastSaved);
        bool shouldSaveToDb = isCritical || !hasPrevious || (now - lastSaved).TotalSeconds >= 30;

        if (shouldSaveToDb)
        {
            _lastSavedTimestamps[vitals.PatientId] = now;
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                var log = new VitalLog
                {
                    PatientId = vitals.PatientId,
                    BPM = vitals.HeartRate,
                    SpO2 = vitals.SpO2,
                    Temperature = vitals.Temperature,
                    Glucose = vitals.Glucose,
                    RecordedAt = now
                };

                db.VitalLogs.Add(log);
                await db.SaveChangesAsync();

                _logger.LogInformation("Saved VitalLog to DB for Patient {PatientId} (Critical={IsCritical}, Reason={Reason})",
                    vitals.PatientId, isCritical, criticalReason);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to persist VitalLog for Patient {PatientId}", vitals.PatientId);
            }
        }
    }

    private async Task HandleEcgMessageAsync(string json)
    {
        var ecg = JsonSerializer.Deserialize<MqttEcgMessage>(json);
        if (ecg == null || ecg.Samples.Count == 0) return;

        // High-speed real-time forwarding to SignalR without saving in DB
        await _hubContext.Clients.All.SendAsync("ReceiveEcg", new
        {
            patientId = ecg.PatientId,
            samples = ecg.Samples,
            timestamp = DateTime.UtcNow
        });
    }
}
