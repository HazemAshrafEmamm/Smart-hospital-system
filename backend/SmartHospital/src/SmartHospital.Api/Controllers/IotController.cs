using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SmartHospital.Api.Hubs;
using System.Text.Json.Serialization;

namespace SmartHospital.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class IotController : ControllerBase
{
    private readonly IHubContext<VitalsHub> _hubContext;

    public IotController(IHubContext<VitalsHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public class VitalsPayload
    {
        [JsonPropertyName("roomId")]
        public string RoomId { get; set; } = string.Empty;
        
        [JsonPropertyName("heartRate")]
        public int HeartRate { get; set; }
        
        [JsonPropertyName("oxygenLevel")]
        public int OxygenLevel { get; set; }
        
        [JsonPropertyName("ecgPattern")]
        public string EcgPattern { get; set; } = "Normal";
    }

    [HttpPost("vitals")]
    public async Task<IActionResult> ReceiveVitals([FromBody] VitalsPayload payload)
    {
        // In a real app, this might check an API key for the IoT device.
        // Broadcast the vitals to all connected SignalR clients (the Medical Dashboard)
        await _hubContext.Clients.All.SendAsync("ReceiveVitals", payload);
        
        return Ok(new { message = "Vitals broadcasted successfully" });
    }
}
