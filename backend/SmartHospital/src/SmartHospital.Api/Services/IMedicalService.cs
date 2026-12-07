using SmartHospital.Api.Models.DTOs.Medical;

namespace SmartHospital.Api.Services;

public interface IMedicalService
{
    // Patients
    Task<List<PatientDto>> GetAllPatientsAsync();
    Task<List<PatientDto>> GetInpatientsAsync();
    Task<PatientDto?> GetPatientByIdAsync(int id);
    Task<PatientDto?> GetPatientByUserIdAsync(int userId);
    Task<int?> GetDoctorIdByUserIdAsync(int userId);

    // Appointments
    Task<AppointmentDto> CreateAppointmentAsync(CreateAppointmentRequest request);
    Task<List<AppointmentDto>> GetAppointmentsByPatientAsync(int patientId);
    Task<List<AppointmentDto>> GetAppointmentsByDoctorAsync(int doctorId);
    Task<List<AppointmentDto>> GetAllAppointmentsAsync();
    Task<bool> UpdateAppointmentStatusAsync(int id, string status);

    // Prescriptions
    Task<PrescriptionDto> CreatePrescriptionAsync(CreatePrescriptionRequest request);
    Task<List<PrescriptionDto>> GetPrescriptionsByPatientAsync(int patientId);
    Task<List<PrescriptionDto>> GetPendingPrescriptionsAsync();
    Task<List<PrescriptionDto>> GetAllPrescriptionsAsync();
    Task<bool> DispensePrescriptionAsync(int id, List<int> dispensedItemIds);

    // Inventory
    Task<List<MedicationInventoryDto>> GetMedicationInventoryAsync();

    // Rooms
    Task<List<RoomDto>> GetAllRoomsAsync();
    Task<bool> AssignPatientToRoomAsync(int patientId, int roomId);
    Task<bool> UnassignPatientFromRoomAsync(int patientId);
}
