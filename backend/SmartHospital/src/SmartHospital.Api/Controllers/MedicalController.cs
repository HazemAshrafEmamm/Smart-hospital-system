using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartHospital.Api.Models.DTOs.Medical;
using SmartHospital.Api.Services;

namespace SmartHospital.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Require auth for all medical routes
public class MedicalController : ControllerBase
{
    private readonly IMedicalService _medicalService;

    public MedicalController(IMedicalService medicalService)
    {
        _medicalService = medicalService;
    }

    // ==========================================
    // PATIENTS
    // ==========================================
    [HttpGet("patients")]
    [Authorize(Roles = "Doctor,Nurse,Admin")]
    public async Task<IActionResult> GetAllPatients()
    {
        var patients = await _medicalService.GetAllPatientsAsync();
        return Ok(patients);
    }

    [HttpGet("patients/inpatients")]
    [Authorize(Roles = "Doctor,Nurse")]
    public async Task<IActionResult> GetInpatients()
    {
        var patients = await _medicalService.GetInpatientsAsync();
        return Ok(patients);
    }

    [HttpGet("patients/{id}")]
    public async Task<IActionResult> GetPatient(int id)
    {
        var patient = await _medicalService.GetPatientByIdAsync(id);
        if (patient == null) return NotFound();
        return Ok(patient);
    }

    // ==========================================
    // APPOINTMENTS
    // ==========================================
    [HttpGet("appointments")]
    public async Task<IActionResult> GetAllAppointments()
    {
        var appointments = await _medicalService.GetAllAppointmentsAsync();
        return Ok(appointments);
    }

    [HttpGet("appointments/my")]
    [Authorize(Roles = "Patient")]
    public async Task<IActionResult> GetMyAppointments()
    {
        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
            return Unauthorized();
            
        var patient = await _medicalService.GetPatientByUserIdAsync(userId);
        if (patient == null) return NotFound("Patient profile not found");
        
        var appointments = await _medicalService.GetAppointmentsByPatientAsync(patient.Id);
        return Ok(appointments);
    }

    [HttpPost("appointments")]
    [Authorize(Roles = "Patient,Admin,Doctor")]
    public async Task<IActionResult> CreateAppointment([FromBody] CreateAppointmentRequest request)
    {
        var appt = await _medicalService.CreateAppointmentAsync(request);
        return Ok(appt);
    }

    [HttpPut("appointments/{id}/status")]
    [Authorize(Roles = "Doctor,Nurse,Admin")]
    public async Task<IActionResult> UpdateAppointmentStatus(int id, [FromBody] string status)
    {
        var success = await _medicalService.UpdateAppointmentStatusAsync(id, status);
        if (!success) return NotFound();
        return Ok(new { message = "Status updated" });
    }

    // ==========================================
    // PRESCRIPTIONS
    // ==========================================
    [HttpGet("prescriptions/pending")]
    [Authorize(Roles = "Pharmacist,Admin")]
    public async Task<IActionResult> GetPendingPrescriptions()
    {
        var pres = await _medicalService.GetPendingPrescriptionsAsync();
        return Ok(pres);
    }

    [HttpGet("prescriptions/all")]
    [Authorize(Roles = "Pharmacist,Admin")]
    public async Task<IActionResult> GetAllPrescriptions()
    {
        var pres = await _medicalService.GetAllPrescriptionsAsync();
        return Ok(pres);
    }

    [HttpGet("prescriptions/my")]
    [Authorize(Roles = "Patient")]
    public async Task<IActionResult> GetMyPrescriptions()
    {
        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
            return Unauthorized();
            
        var patient = await _medicalService.GetPatientByUserIdAsync(userId);
        if (patient == null) return NotFound("Patient profile not found");
        
        var pres = await _medicalService.GetPrescriptionsByPatientAsync(patient.Id);
        return Ok(pres);
    }

    [HttpPost("prescriptions")]
    [Authorize(Roles = "Doctor")]
    public async Task<IActionResult> CreatePrescription([FromBody] CreatePrescriptionRequest request)
    {
        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
            return Unauthorized();
            
        var doctorId = await _medicalService.GetDoctorIdByUserIdAsync(userId);
        if (doctorId == null) return BadRequest(new { message = "Doctor profile not found for this user." });

        request.DoctorId = doctorId.Value;
        var pres = await _medicalService.CreatePrescriptionAsync(request);
        return Ok(pres);
    }
    [HttpPost("prescriptions/{id}/dispense")]
    [Authorize(Roles = "Pharmacist")]
    public async Task<IActionResult> DispensePrescription(int id, [FromBody] List<int> dispensedItemIds)
    {
        var success = await _medicalService.DispensePrescriptionAsync(id, dispensedItemIds);
        if (!success) return NotFound();
        return Ok(new { message = "Prescription dispensing processed successfully" });
    }

    // ==========================================
    // INVENTORY
    // ==========================================
    [HttpGet("inventory")]
    [Authorize(Roles = "Pharmacist,Doctor,Admin")]
    public async Task<IActionResult> GetInventory()
    {
        var inventory = await _medicalService.GetMedicationInventoryAsync();
        return Ok(inventory);
    }

    // ==========================================
    // ROOMS
    // ==========================================
    [HttpGet("rooms")]
    [Authorize(Roles = "Admin,Doctor,Nurse")]
    public async Task<IActionResult> GetAllRooms()
    {
        var rooms = await _medicalService.GetAllRoomsAsync();
        return Ok(rooms);
    }

    [HttpPost("rooms/{roomId}/assign/{patientId}")]
    [Authorize(Roles = "Admin,Nurse")]
    public async Task<IActionResult> AssignPatientToRoom(int roomId, int patientId)
    {
        var success = await _medicalService.AssignPatientToRoomAsync(patientId, roomId);
        if (!success) return BadRequest(new { message = "Failed to assign patient. Ensure both exist." });
        return Ok(new { message = "Patient assigned successfully" });
    }

    [HttpPost("rooms/unassign/{patientId}")]
    [Authorize(Roles = "Admin,Nurse")]
    public async Task<IActionResult> UnassignPatientFromRoom(int patientId)
    {
        var success = await _medicalService.UnassignPatientFromRoomAsync(patientId);
        if (!success) return BadRequest(new { message = "Failed to unassign patient." });
        return Ok(new { message = "Patient unassigned successfully" });
    }
}
