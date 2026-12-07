using Microsoft.AspNetCore.SignalR;

namespace SmartHospital.Api.Hubs;

public class SecurityHub : Hub
{
    // Clients will listen for:
    // "ReceiveParkingUpdate"
    // "ReceiveAttendanceLog"
    // "ReceivePpeLog"
}
