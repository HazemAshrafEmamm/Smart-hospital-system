using System.Buffers;
using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.SignalR;
using MQTTnet;
using SmartHospital.Api.Hubs;

namespace SmartHospital.Api.Services.Background;

public class SmartRoomTelemetryPayload
{
    [JsonPropertyName("roomId")]
    public string RoomId { get; set; } = "101";

    [JsonPropertyName("temperature")]
    public float Temperature { get; set; } = 24.0f;

    [JsonPropertyName("humidity")]
    public float Humidity { get; set; } = 45.0f;

    [JsonPropertyName("dhtValid")]
    public bool DhtValid { get; set; }

    [JsonPropertyName("smokeRaw")]
    public int SmokeRaw { get; set; }

    [JsonPropertyName("smokePercent")]
    public int SmokePercent { get; set; }

    [JsonPropertyName("smokeThreshold")]
    public int SmokeThreshold { get; set; } = 921;

    [JsonPropertyName("smokeAlert")]
    public bool SmokeAlert { get; set; }

    [JsonPropertyName("buzzerMuted")]
    public bool BuzzerMuted { get; set; }

    [JsonPropertyName("lightOn")]
    public bool LightOn { get; set; }

    [JsonPropertyName("lightLevel")]
    public int LightLevel { get; set; }

    [JsonPropertyName("lastIrCommand")]
    public string LastIrCommand { get; set; } = "Ready";

    [JsonPropertyName("isOnline")]
    public bool IsOnline { get; set; }

    [JsonPropertyName("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

public class CapturedIrPayload
{
    [JsonPropertyName("roomId")]
    public string RoomId { get; set; } = "101";

    [JsonPropertyName("protocol")]
    public string Protocol { get; set; } = "NEC";

    [JsonPropertyName("hexCode")]
    public string HexCode { get; set; } = string.Empty;

    [JsonPropertyName("bits")]
    public int Bits { get; set; } = 32;

    [JsonPropertyName("capturedAt")]
    public DateTime CapturedAt { get; set; } = DateTime.UtcNow;
}

public class MqttSmartRoomService : BackgroundService
{
    private readonly IHubContext<SmartRoomHub> _roomHub;
    private readonly ILogger<MqttSmartRoomService> _logger;
    private readonly IConfiguration _config;

    private IMqttClient? _client;
    private readonly ConcurrentDictionary<string, SmartRoomTelemetryPayload> _roomStates = new();
    private readonly ConcurrentDictionary<string, CapturedIrPayload> _lastCapturedIr = new();

    public MqttSmartRoomService(
        IHubContext<SmartRoomHub> roomHub,
        ILogger<MqttSmartRoomService> logger,
        IConfiguration config)
    {
        _roomHub = roomHub;
        _logger = logger;
        _config = config;
    }

    public bool IsBrokerConnected => _client?.IsConnected ?? false;

    public SmartRoomTelemetryPayload GetRoomState(string roomId)
    {
        if (_roomStates.TryGetValue(roomId, out var state))
        {
            // Consider node offline if no telemetry arrived in the last 10 seconds
            bool recent = (DateTime.UtcNow - state.Timestamp).TotalSeconds <= 10;
            state.IsOnline = recent && IsBrokerConnected;
            return state;
        }

        return new SmartRoomTelemetryPayload
        {
            RoomId = roomId,
            IsOnline = false,
            Timestamp = DateTime.UtcNow
        };
    }

    public CapturedIrPayload? GetLastCapturedIr(string roomId)
    {
        _lastCapturedIr.TryGetValue(roomId, out var captured);
        return captured;
    }

    public async Task<bool> PublishRoomCommandAsync(string roomId, object commandObject)
    {
        string json = JsonSerializer.Serialize(commandObject);
        string topic = $"hospital/room/{roomId}/command";

        if (_client == null || !_client.IsConnected)
        {
            _logger.LogWarning("Cannot publish SmartRoom command to {Topic}: MQTT client not connected.", topic);
            return false;
        }

        var message = new MqttApplicationMessageBuilder()
            .WithTopic(topic)
            .WithPayload(json)
            .Build();

        await _client.PublishAsync(message);
        _logger.LogInformation("Published SmartRoom command to {Topic}: {Payload}", topic, json);
        return true;
    }

    public async Task ApplyOptimisticStateAsync(string roomId, Action<SmartRoomTelemetryPayload> mutate)
    {
        var current = _roomStates.GetOrAdd(roomId, id => new SmartRoomTelemetryPayload
        {
            RoomId = id,
            IsOnline = false,
            Timestamp = DateTime.UtcNow
        });

        mutate(current);
        await _roomHub.Clients.All.SendAsync("ReceiveRoomTelemetry", current);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        string host = _config["Mqtt:Host"] ?? "localhost";
        int port = int.TryParse(_config["Mqtt:Port"], out var p) ? p : 1883;

        var factory = new MqttClientFactory();
        _client = factory.CreateMqttClient();

        var options = new MqttClientOptionsBuilder()
            .WithTcpServer(host, port)
            .WithClientId($"SmartHospital_SmartRoom_{Guid.NewGuid():N}")
            .WithCleanSession()
            .Build();

        _client.ApplicationMessageReceivedAsync += async e =>
        {
            try
            {
                string topic = e.ApplicationMessage.Topic;
                string json = Encoding.UTF8.GetString(e.ApplicationMessage.Payload.ToArray());

                if (topic.EndsWith("/telemetry", StringComparison.OrdinalIgnoreCase))
                {
                    var telemetry = JsonSerializer.Deserialize<SmartRoomTelemetryPayload>(json);
                    if (telemetry != null)
                    {
                        telemetry.IsOnline = true;
                        telemetry.Timestamp = DateTime.UtcNow;
                        _roomStates[telemetry.RoomId] = telemetry;

                        await _roomHub.Clients.All.SendAsync("ReceiveRoomTelemetry", telemetry);
                    }
                }
                else if (topic.EndsWith("/ir/captured", StringComparison.OrdinalIgnoreCase))
                {
                    var captured = JsonSerializer.Deserialize<CapturedIrPayload>(json);
                    if (captured != null && !string.IsNullOrWhiteSpace(captured.HexCode))
                    {
                        captured.CapturedAt = DateTime.UtcNow;
                        _lastCapturedIr[captured.RoomId] = captured;

                        _logger.LogInformation("IR Signal Captured in Room {RoomId}: {Protocol} {Hex} ({Bits} bits)",
                            captured.RoomId, captured.Protocol, captured.HexCode, captured.Bits);

                        await _roomHub.Clients.All.SendAsync("ReceiveIrCaptured", captured);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing SmartRoom MQTT message on {Topic}", e.ApplicationMessage.Topic);
            }
        };

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!_client.IsConnected)
                {
                    await _client.ConnectAsync(options, stoppingToken);
                    await _client.SubscribeAsync("hospital/room/+/telemetry", cancellationToken: stoppingToken);
                    await _client.SubscribeAsync("hospital/room/+/ir/captured", cancellationToken: stoppingToken);
                    _logger.LogInformation("SmartRoom MQTT Service subscribed to 'hospital/room/+/telemetry' & 'hospital/room/+/ir/captured'");
                }

                await Task.Delay(5000, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning("SmartRoom MQTT connection retry in 5s ({Message})", ex.Message);
                await Task.Delay(5000, stoppingToken);
            }
        }

        if (_client.IsConnected)
        {
            await _client.DisconnectAsync(cancellationToken: CancellationToken.None);
        }
    }
}
