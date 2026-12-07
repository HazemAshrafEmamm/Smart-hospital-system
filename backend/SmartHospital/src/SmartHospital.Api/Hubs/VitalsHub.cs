using Microsoft.AspNetCore.SignalR;

namespace SmartHospital.Api.Hubs;

public class VitalsHub : Hub
{
    // Clients can call this method if they want to send data (optional).
    // Mostly, the backend will push data TO the clients.
    public async Task SendVitalsUpdate(string roomId, int heartRate, int oxygenLevel, string ecgPattern)
    {
        await Clients.All.SendAsync("ReceiveVitals", roomId, heartRate, oxygenLevel, ecgPattern);
    }
}
