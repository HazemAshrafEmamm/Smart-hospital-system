namespace SmartHospital.Api.Models.Domain;

public class Patient
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string NationalId { get; set; } = string.Empty;
    public DateTime DateOfBirth { get; set; }
    public string Gender { get; set; } = string.Empty;
    public string BloodType { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public int? AssignedRoomId { get; set; }

    // Navigation
    public User User { get; set; } = null!;
    public Room? AssignedRoom { get; set; }
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    public ICollection<VitalLog> VitalLogs { get; set; } = new List<VitalLog>();
}
