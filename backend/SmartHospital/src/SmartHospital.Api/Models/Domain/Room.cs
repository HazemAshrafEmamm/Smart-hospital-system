namespace SmartHospital.Api.Models.Domain;

public class Room
{
    public int Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public string Ward { get; set; } = string.Empty;
    public bool LightOn { get; set; } = false;
    public bool NurseCallActive { get; set; } = false;

    // Navigation
    public ICollection<Patient> Patients { get; set; } = new List<Patient>();
}
