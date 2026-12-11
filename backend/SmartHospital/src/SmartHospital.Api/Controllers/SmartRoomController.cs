using Microsoft.AspNetCore.Mvc;
using SmartHospital.Api.Services.Background;

namespace SmartHospital.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SmartRoomController : ControllerBase
{
    private readonly MqttSmartRoomService _smartRoomService;

    public SmartRoomController(MqttSmartRoomService smartRoomService)
    {
        _smartRoomService = smartRoomService;
    }

    public record TvCommandRequest(string Command);
    public record UniversalIrRequest(string Protocol, string HexCode, int Bits = 32, string Label = "Custom IR");
    public record LightCommandRequest(string Action, int? Level = null);
    public record BuzzerCommandRequest(string Action, bool? Muted = null, int? Threshold = null);

    [HttpGet("{roomId}/state")]
    public IActionResult GetState(string roomId)
    {
        var telemetry = _smartRoomService.GetRoomState(roomId);
        var lastCapturedIr = _smartRoomService.GetLastCapturedIr(roomId);
        return Ok(new
        {
            brokerConnected = _smartRoomService.IsBrokerConnected,
            telemetry,
            lastCapturedIr
        });
    }

    [HttpPost("{roomId}/tv")]
    public async Task<IActionResult> SendTvCommand(string roomId, [FromBody] TvCommandRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Command))
            return BadRequest(new { message = "TV command is required." });

        bool sent = await _smartRoomService.PublishRoomCommandAsync(roomId, new
        {
            action = "ir_tv",
            device = "tv",
            command = req.Command
        });

        string friendly = req.Command switch
        {
            "power" => "TV Power",
            "vol_up" => "TV Volume +",
            "vol_down" => "TV Volume -",
            "ch_up" => "TV Channel +",
            "ch_down" => "TV Channel -",
            "mute" => "TV Mute",
            _ => "TV Remote"
        };

        await _smartRoomService.ApplyOptimisticStateAsync(roomId, s =>
        {
            s.LastIrCommand = friendly;
        });

        return Ok(new { sent, roomId, command = req.Command });
    }

    [HttpPost("{roomId}/ir/send")]
    public async Task<IActionResult> SendUniversalIr(string roomId, [FromBody] UniversalIrRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.HexCode))
            return BadRequest(new { message = "HexCode is required." });

        string cleanProtocol = string.IsNullOrWhiteSpace(req.Protocol) ? "NEC" : req.Protocol.Trim().ToUpperInvariant();
        string cleanHex = req.HexCode.Trim();
        if (!cleanHex.StartsWith("0x", StringComparison.OrdinalIgnoreCase))
        {
            cleanHex = "0x" + cleanHex.ToUpperInvariant();
        }

        int bits = req.Bits > 0 ? req.Bits : 32;
        string label = string.IsNullOrWhiteSpace(req.Label) ? "Custom IR" : req.Label.Trim();

        bool sent = await _smartRoomService.PublishRoomCommandAsync(roomId, new
        {
            action = "ir_hex",
            protocol = cleanProtocol,
            hexCode = cleanHex,
            bits,
            label
        });

        await _smartRoomService.ApplyOptimisticStateAsync(roomId, s =>
        {
            s.LastIrCommand = label;
        });

        return Ok(new { sent, roomId, protocol = cleanProtocol, hexCode = cleanHex, bits, label });
    }

    [HttpPost("{roomId}/light")]
    public async Task<IActionResult> ControlLight(string roomId, [FromBody] LightCommandRequest req)
    {
        string action = string.IsNullOrWhiteSpace(req.Action) ? "light_toggle" : req.Action.Trim().ToLowerInvariant();

        bool sent = await _smartRoomService.PublishRoomCommandAsync(roomId, new
        {
            action,
            level = req.Level
        });

        await _smartRoomService.ApplyOptimisticStateAsync(roomId, s =>
        {
            switch (action)
            {
                case "light_on":
                    s.LightOn = true;
                    s.LightLevel = 1;
                    break;
                case "light_off":
                    s.LightOn = false;
                    s.LightLevel = 0;
                    break;
                case "light_toggle":
                    s.LightOn = !s.LightOn;
                    s.LightLevel = s.LightOn ? 1 : 0;
                    break;
                case "light_next":
                    if (!s.LightOn)
                    {
                        s.LightOn = true;
                        s.LightLevel = 1;
                    }
                    else
                    {
                        s.LightLevel = (s.LightLevel % 3) + 1;
                    }
                    break;
                case "light_level":
                    int lvl = Math.Clamp(req.Level ?? 1, 0, 3);
                    s.LightOn = lvl > 0;
                    s.LightLevel = lvl;
                    break;
            }
        });

        return Ok(new { sent, roomId, action, level = req.Level });
    }

    [HttpPost("{roomId}/buzzer")]
    public async Task<IActionResult> ControlBuzzer(string roomId, [FromBody] BuzzerCommandRequest req)
    {
        string action = string.IsNullOrWhiteSpace(req.Action) ? "buzzer_mute" : req.Action.Trim().ToLowerInvariant();

        bool sent = await _smartRoomService.PublishRoomCommandAsync(roomId, new
        {
            action,
            muted = req.Muted ?? true,
            threshold = req.Threshold
        });

        if (action == "buzzer_mute")
        {
            await _smartRoomService.ApplyOptimisticStateAsync(roomId, s =>
            {
                s.BuzzerMuted = req.Muted ?? true;
            });
        }
        else if (action == "set_smoke_threshold" && req.Threshold.HasValue)
        {
            await _smartRoomService.ApplyOptimisticStateAsync(roomId, s =>
            {
                s.SmokeThreshold = req.Threshold.Value;
            });
        }

        return Ok(new { sent, roomId, action });
    }
}
