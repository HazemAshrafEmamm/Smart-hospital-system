namespace SmartHospital.Api.Models.DTOs.Medical;

public class AppointmentDto
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public DateTime ScheduledTime { get; set; }
    public string Status { get; set; } = string.Empty; // Scheduled, Completed, Cancelled
    public string Type { get; set; } = string.Empty; // In-Person, Online
    public string? MeetingLink { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class CreateAppointmentRequest
{
    public int PatientId { get; set; }
    public int DoctorId { get; set; }
    public DateTime ScheduledTime { get; set; }
    public string Type { get; set; } = "In-Person";
    public string Notes { get; set; } = string.Empty;
}

public class PatientDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public DateTime DateOfBirth { get; set; }
    public string Gender { get; set; } = string.Empty;
    public string BloodType { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string EmergencyContact { get; set; } = string.Empty;
    public int? AssignedRoomId { get; set; }
    public string? RoomNumber { get; set; }
}

public class PrescriptionItemDto
{
    public int Id { get; set; }
    public int MedicationId { get; set; }
    public string MedicationName { get; set; } = string.Empty;
    public string Form { get; set; } = string.Empty;
    public string Instructions { get; set; } = string.Empty;
    public bool IsDispensed { get; set; }
}

public class PrescriptionDto
{
    public int Id { get; set; }
    public int AppointmentId { get; set; }
    public List<PrescriptionItemDto> Items { get; set; } = new();
    public string Status { get; set; } = string.Empty; // Pending, Dispensed
    public DateTime CreatedAt { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
}

public class CreatePrescriptionItemRequest
{
    public int MedicationId { get; set; }
    public string Instructions { get; set; } = string.Empty;
}

public class CreatePrescriptionRequest
{
    public int AppointmentId { get; set; }
    public int PatientId { get; set; }
    public int DoctorId { get; set; }
    public List<CreatePrescriptionItemRequest> Items { get; set; } = new();
}

public class MedicationInventoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Form { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public int QuantityInStock { get; set; }
    public bool IsAvailable { get; set; }
}

public class RoomDto
{
    public int Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public string Ward { get; set; } = string.Empty;
    public bool LightOn { get; set; }
    public bool NurseCallActive { get; set; }
    
    // Summary of patients assigned to this room
    public List<PatientDto> AssignedPatients { get; set; } = new();
}
