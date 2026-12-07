using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using SmartHospital.Api.Data;
using SmartHospital.Api.Hubs;
using SmartHospital.Api.Models.Domain;

namespace SmartHospital.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SecurityController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<SecurityHub> _hubContext;

    public SecurityController(AppDbContext db, IHubContext<SecurityHub> hubContext)
    {
        _db = db;
        _hubContext = hubContext;
    }

    // ==========================================
    // PARKING
    // ==========================================
    [HttpGet("parking")]
    public async Task<IActionResult> GetParkingSlots()
    {
        var slots = await _db.ParkingSlots
            .Where(s => s.SlotNumber.StartsWith("P"))
            .OrderBy(s => s.SlotNumber)
            .Take(5)
            .ToListAsync();
        return Ok(slots);
    }

    public class ParkingPayload
    {
        public string SlotNumber { get; set; } = string.Empty;
        public bool IsOccupied { get; set; }
    }

    [HttpPost("parking")]
    public async Task<IActionResult> UpdateParking([FromBody] ParkingPayload payload)
    {
        var slot = await _db.ParkingSlots.FirstOrDefaultAsync(s => s.SlotNumber == payload.SlotNumber);
        if (slot == null)
        {
            // Auto-create for simulation purposes
            slot = new ParkingSlot { SlotNumber = payload.SlotNumber };
            _db.ParkingSlots.Add(slot);
        }
        
        slot.IsOccupied = payload.IsOccupied;
        slot.LastUpdated = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        await _hubContext.Clients.All.SendAsync("ReceiveParkingUpdate", slot);
        return Ok(slot);
    }

    // ==========================================
    // ATTENDANCE
    // ==========================================
    [HttpGet("attendance")]
    public async Task<IActionResult> GetAttendanceLogs([FromQuery] DateTime? date)
    {
        var targetDate = date?.Date ?? DateTime.UtcNow.Date;

        var logs = await _db.AttendanceLogs
            .Include(a => a.User)
            .Where(a => a.CheckIn.Date == targetDate)
            .OrderByDescending(a => a.CheckIn)
            .Take(200) 
            .Select(a => new
            {
                a.Id,
                a.UserId,
                FullName = a.User.FullName,
                Role = a.User.Role,
                a.Method,
                a.CheckIn,
                a.CheckOut
            })
            .ToListAsync();
        return Ok(logs);
    }

    public class AttendancePayload
    {
        public int UserId { get; set; }
        public string Method { get; set; } = "Face Recognition";
    }

    [HttpPost("attendance")]
    public async Task<IActionResult> LogAttendance([FromBody] AttendancePayload payload)
    {
        var user = await _db.Users.FindAsync(payload.UserId);
        if (user == null) return NotFound(new { message = "User not found" });

        var log = new AttendanceLog
        {
            UserId = payload.UserId,
            Method = payload.Method,
            CheckIn = DateTime.UtcNow
        };

        _db.AttendanceLogs.Add(log);
        await _db.SaveChangesAsync();

        var broadcastData = new {
            log.Id,
            log.UserId,
            FullName = user.FullName,
            Role = user.Role,
            log.Method,
            log.CheckIn,
            log.CheckOut
        };

        await _hubContext.Clients.All.SendAsync("ReceiveAttendanceLog", broadcastData);
        return Ok(broadcastData);
    }

    [HttpPost("attendance/manual")]
    public async Task<IActionResult> LogManualAttendance([FromBody] AttendancePayload payload)
    {
        var user = await _db.Users.FindAsync(payload.UserId);
        if (user == null) return NotFound(new { message = "User not found" });

        var today = DateTime.UtcNow.Date;
        var existingLog = await _db.AttendanceLogs
            .Where(a => a.UserId == user.Id && a.CheckIn.Date == today && a.CheckOut == null)
            .OrderByDescending(a => a.CheckIn)
            .FirstOrDefaultAsync();

        AttendanceLog log;
        string action;

        if (existingLog != null)
        {
            existingLog.CheckOut = DateTime.UtcNow;
            log = existingLog;
            action = "CheckOut";
        }
        else
        {
            log = new AttendanceLog
            {
                UserId = user.Id,
                Method = "Manual",
                CheckIn = DateTime.UtcNow
            };
            _db.AttendanceLogs.Add(log);
            action = "CheckIn";
        }

        await _db.SaveChangesAsync();

        var broadcastData = new {
            log.Id,
            log.UserId,
            FullName = user.FullName,
            Role = user.Role,
            log.Method,
            log.CheckIn,
            log.CheckOut
        };

        await _hubContext.Clients.All.SendAsync("ReceiveAttendanceLog", broadcastData);
        return Ok(new { message = $"Successfully {action}", user = user.FullName, role = user.Role });
    }

    public class RfidPayload
    {
        public string Uid { get; set; } = string.Empty;
    }

    [HttpPost("attendance/rfid")]
    public async Task<IActionResult> LogRfidAttendance([FromBody] RfidPayload payload)
    {
        // Normalize UID to uppercase to avoid case sensitivity issues
        string normalizedUid = payload.Uid.Trim().ToUpper();
        
        var user = await _db.Users.FirstOrDefaultAsync(u => u.RfidUid == normalizedUid);
        if (user == null) return NotFound(new { message = "Card not registered" });

        var today = DateTime.UtcNow.Date;
        var existingLog = await _db.AttendanceLogs
            .Where(a => a.UserId == user.Id && a.CheckIn.Date == today && a.CheckOut == null)
            .OrderByDescending(a => a.CheckIn)
            .FirstOrDefaultAsync();

        AttendanceLog log;
        string action;

        if (existingLog != null)
        {
            // Already checked in -> check out
            existingLog.CheckOut = DateTime.UtcNow;
            log = existingLog;
            action = "CheckOut";
        }
        else
        {
            // Check in
            log = new AttendanceLog
            {
                UserId = user.Id,
                Method = "RFID",
                CheckIn = DateTime.UtcNow
            };
            _db.AttendanceLogs.Add(log);
            action = "CheckIn";
        }

        await _db.SaveChangesAsync();

        var broadcastData = new {
            log.Id,
            log.UserId,
            FullName = user.FullName,
            Role = user.Role,
            log.Method,
            log.CheckIn,
            log.CheckOut
        };

        await _hubContext.Clients.All.SendAsync("ReceiveAttendanceLog", broadcastData);
        return Ok(new { message = $"Successfully {action}", user = user.FullName, role = user.Role });
    }

    // ==========================================
    // PPE DETECTION
    // ==========================================
    [HttpGet("ppe")]
    public async Task<IActionResult> GetPpeLogs()
    {
        var logs = await _db.PpeLogs
            .OrderByDescending(p => p.DetectedAt)
            .Take(50)
            .ToListAsync();
        return Ok(logs);
    }

    public class PpePayload
    {
        public bool MaskDetected { get; set; }
        public string CameraLocation { get; set; } = string.Empty;
    }

    [HttpPost("ppe")]
    public async Task<IActionResult> LogPpeDetection([FromBody] PpePayload payload)
    {
        var log = new PpeLog
        {
            MaskDetected = payload.MaskDetected,
            CameraLocation = payload.CameraLocation,
            AccessDecision = payload.MaskDetected ? "Granted" : "Denied",
            DetectedAt = DateTime.UtcNow
        };

        _db.PpeLogs.Add(log);
        await _db.SaveChangesAsync();

        await _hubContext.Clients.All.SendAsync("ReceivePpeLog", log);
        return Ok(log);
    }
}
