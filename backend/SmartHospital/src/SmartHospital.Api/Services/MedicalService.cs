using Microsoft.EntityFrameworkCore;
using SmartHospital.Api.Data;
using SmartHospital.Api.Helpers;
using SmartHospital.Api.Models.Domain;
using SmartHospital.Api.Models.DTOs.Medical;

namespace SmartHospital.Api.Services;

public class MedicalService : IMedicalService
{
    private readonly AppDbContext _db;

    public MedicalService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<PatientDto>> GetAllPatientsAsync()
    {
        return await _db.Patients
            .Include(p => p.User)
            .Include(p => p.AssignedRoom)
            .Select(p => new PatientDto
            {
                Id = p.Id,
                UserId = p.UserId,
                FullName = p.User.FullName,
                Email = p.User.Email,
                DateOfBirth = p.DateOfBirth,
                Gender = p.Gender,
                BloodType = p.BloodType,
                Phone = p.Phone,
                EmergencyContact = string.Empty,
                AssignedRoomId = p.AssignedRoomId,
                RoomNumber = p.AssignedRoom != null ? p.AssignedRoom.RoomNumber : null
            })
            .ToListAsync();
    }

    public async Task<List<PatientDto>> GetInpatientsAsync()
    {
        return await _db.Patients
            .Include(p => p.User)
            .Include(p => p.AssignedRoom)
            .Where(p => p.AssignedRoomId != null) // Inpatient filter
            .Select(p => new PatientDto
            {
                Id = p.Id,
                UserId = p.UserId,
                FullName = p.User.FullName,
                Email = p.User.Email,
                DateOfBirth = p.DateOfBirth,
                Gender = p.Gender,
                BloodType = p.BloodType,
                Phone = p.Phone,
                EmergencyContact = string.Empty,
                AssignedRoomId = p.AssignedRoomId,
                RoomNumber = p.AssignedRoom != null ? p.AssignedRoom.RoomNumber : null
            })
            .ToListAsync();
    }

    public async Task<PatientDto?> GetPatientByIdAsync(int id)
    {
        var p = await _db.Patients
            .Include(p => p.User)
            .Include(p => p.AssignedRoom)
            .FirstOrDefaultAsync(x => x.Id == id);
            
        if (p == null) return null;

        return new PatientDto
        {
            Id = p.Id,
            UserId = p.UserId,
            FullName = p.User.FullName,
            Email = p.User.Email,
            DateOfBirth = p.DateOfBirth,
            Gender = p.Gender,
            BloodType = p.BloodType,
            Phone = p.Phone,
            EmergencyContact = string.Empty,
            AssignedRoomId = p.AssignedRoomId,
            RoomNumber = p.AssignedRoom?.RoomNumber
        };
    }

    public async Task<PatientDto?> GetPatientByUserIdAsync(int userId)
    {
        var p = await _db.Patients
            .Include(x => x.User)
            .Include(x => x.AssignedRoom)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (p == null) return null;

        return new PatientDto
        {
            Id = p.Id,
            UserId = p.UserId,
            FullName = p.User.FullName,
            Email = p.User.Email,
            DateOfBirth = p.DateOfBirth,
            Gender = p.Gender,
            BloodType = p.BloodType,
            Phone = p.Phone,
            EmergencyContact = string.Empty,
            AssignedRoomId = p.AssignedRoomId,
            RoomNumber = p.AssignedRoom?.RoomNumber
        };
    }

    public async Task<int?> GetDoctorIdByUserIdAsync(int userId)
    {
        var doctor = await _db.Doctors.FirstOrDefaultAsync(d => d.UserId == userId);
        return doctor?.Id;
    }

    public async Task<AppointmentDto> CreateAppointmentAsync(CreateAppointmentRequest request)
    {
        string? link = null;
        if (request.Type == "Online")
        {
            link = MeetingLinkGenerator.Generate();
        }

        var appointment = new Appointment
        {
            PatientId = request.PatientId,
            DoctorId = request.DoctorId,
            ScheduledAt = request.ScheduledTime,
            Status = "Scheduled",
            Type = request.Type,
            MeetingLink = link,
            Notes = request.Notes
        };

        _db.Appointments.Add(appointment);
        await _db.SaveChangesAsync();

        // Load relations for DTO
        await _db.Entry(appointment).Reference(a => a.Patient).Query().Include(p => p.User).LoadAsync();
        await _db.Entry(appointment).Reference(a => a.Doctor).Query().Include(d => d.User).LoadAsync();

        return new AppointmentDto
        {
            Id = appointment.Id,
            PatientId = appointment.PatientId,
            PatientName = appointment.Patient.User.FullName,
            DoctorId = appointment.DoctorId,
            DoctorName = appointment.Doctor.User.FullName,
            ScheduledTime = appointment.ScheduledAt,
            Status = appointment.Status,
            Type = appointment.Type,
            MeetingLink = appointment.MeetingLink,
            Notes = appointment.Notes
        };
    }

    public async Task<List<AppointmentDto>> GetAppointmentsByPatientAsync(int patientId)
    {
        return await _db.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Where(a => a.PatientId == patientId)
            .Select(a => new AppointmentDto
            {
                Id = a.Id,
                PatientId = a.PatientId,
                PatientName = a.Patient.User.FullName,
                DoctorId = a.DoctorId,
                DoctorName = a.Doctor.User.FullName,
                ScheduledTime = a.ScheduledAt,
                Status = a.Status,
                Type = a.Type,
                MeetingLink = a.MeetingLink,
                Notes = a.Notes
            })
            .ToListAsync();
    }

    public async Task<List<AppointmentDto>> GetAppointmentsByDoctorAsync(int doctorId)
    {
        return await _db.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Where(a => a.DoctorId == doctorId)
            .Select(a => new AppointmentDto
            {
                Id = a.Id,
                PatientId = a.PatientId,
                PatientName = a.Patient.User.FullName,
                DoctorId = a.DoctorId,
                DoctorName = a.Doctor.User.FullName,
                ScheduledTime = a.ScheduledAt,
                Status = a.Status,
                Type = a.Type,
                MeetingLink = a.MeetingLink,
                Notes = a.Notes
            })
            .ToListAsync();
    }

    public async Task<List<AppointmentDto>> GetAllAppointmentsAsync()
    {
        return await _db.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Select(a => new AppointmentDto
            {
                Id = a.Id,
                PatientId = a.PatientId,
                PatientName = a.Patient.User.FullName,
                DoctorId = a.DoctorId,
                DoctorName = a.Doctor.User.FullName,
                ScheduledTime = a.ScheduledAt,
                Status = a.Status,
                Type = a.Type,
                MeetingLink = a.MeetingLink,
                Notes = a.Notes
            })
            .ToListAsync();
    }

    public async Task<bool> UpdateAppointmentStatusAsync(int id, string status)
    {
        var appt = await _db.Appointments.FindAsync(id);
        if (appt == null) return false;
        
        appt.Status = status;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PrescriptionDto> CreatePrescriptionAsync(CreatePrescriptionRequest request)
    {
        var pres = await _db.Prescriptions
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.AppointmentId == request.AppointmentId);

        if (pres == null)
        {
            pres = new Prescription
            {
                AppointmentId = request.AppointmentId,
                PatientId = request.PatientId,
                DoctorId = request.DoctorId,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };
            _db.Prescriptions.Add(pres);
        }
        else
        {
            pres.Status = "Pending";
        }

        foreach (var reqItem in request.Items)
        {
            pres.Items.Add(new PrescriptionItem
            {
                MedicationId = reqItem.MedicationId,
                Instructions = reqItem.Instructions,
                IsDispensed = false
            });
        }

        await _db.SaveChangesAsync();

        await _db.Entry(pres).Reference(p => p.Patient).Query().Include(x => x.User).LoadAsync();
        await _db.Entry(pres).Reference(p => p.Doctor).Query().Include(x => x.User).LoadAsync();
        await _db.Entry(pres).Collection(p => p.Items).Query().Include(x => x.Medication).LoadAsync();

        return new PrescriptionDto
        {
            Id = pres.Id,
            AppointmentId = pres.AppointmentId,
            Status = pres.Status,
            CreatedAt = pres.CreatedAt,
            DoctorName = pres.Doctor.User.FullName,
            PatientName = pres.Patient.User.FullName,
            Items = pres.Items.Select(i => new PrescriptionItemDto
            {
                Id = i.Id,
                MedicationId = i.MedicationId,
                MedicationName = i.Medication.Name,
                Form = i.Medication.Form,
                Instructions = i.Instructions,
                IsDispensed = i.IsDispensed
            }).ToList()
        };
    }

    public async Task<List<PrescriptionDto>> GetPrescriptionsByPatientAsync(int patientId)
    {
        return await _db.Prescriptions
            .Include(p => p.Patient).ThenInclude(x => x.User)
            .Include(p => p.Doctor).ThenInclude(x => x.User)
            .Include(p => p.Items).ThenInclude(i => i.Medication)
            .Where(p => p.PatientId == patientId)
            .Select(p => new PrescriptionDto
            {
                Id = p.Id,
                AppointmentId = p.AppointmentId,
                Status = p.Status,
                CreatedAt = p.CreatedAt,
                DoctorName = p.Doctor.User.FullName,
                PatientName = p.Patient.User.FullName,
                Items = p.Items.Select(i => new PrescriptionItemDto
                {
                    Id = i.Id,
                    MedicationId = i.MedicationId,
                    MedicationName = i.Medication.Name,
                    Form = i.Medication.Form,
                    Instructions = i.Instructions,
                    IsDispensed = i.IsDispensed
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<List<PrescriptionDto>> GetPendingPrescriptionsAsync()
    {
        return await _db.Prescriptions
            .Include(p => p.Patient).ThenInclude(x => x.User)
            .Include(p => p.Doctor).ThenInclude(x => x.User)
            .Include(p => p.Items).ThenInclude(i => i.Medication)
            .Where(p => p.Status == "Pending")
            .Select(p => new PrescriptionDto
            {
                Id = p.Id,
                AppointmentId = p.AppointmentId,
                Status = p.Status,
                CreatedAt = p.CreatedAt,
                DoctorName = p.Doctor.User.FullName,
                PatientName = p.Patient.User.FullName,
                Items = p.Items.Select(i => new PrescriptionItemDto
                {
                    Id = i.Id,
                    MedicationId = i.MedicationId,
                    MedicationName = i.Medication.Name,
                    Form = i.Medication.Form,
                    Instructions = i.Instructions,
                    IsDispensed = i.IsDispensed
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<List<PrescriptionDto>> GetAllPrescriptionsAsync()
    {
        return await _db.Prescriptions
            .Include(p => p.Patient).ThenInclude(x => x.User)
            .Include(p => p.Doctor).ThenInclude(x => x.User)
            .Include(p => p.Items).ThenInclude(i => i.Medication)
            .Select(p => new PrescriptionDto
            {
                Id = p.Id,
                AppointmentId = p.AppointmentId,
                Status = p.Status,
                CreatedAt = p.CreatedAt,
                DoctorName = p.Doctor.User.FullName,
                PatientName = p.Patient.User.FullName,
                Items = p.Items.Select(i => new PrescriptionItemDto
                {
                    Id = i.Id,
                    MedicationId = i.MedicationId,
                    MedicationName = i.Medication.Name,
                    Form = i.Medication.Form,
                    Instructions = i.Instructions,
                    IsDispensed = i.IsDispensed
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<bool> DispensePrescriptionAsync(int id, List<int> dispensedItemIds)
    {
        var pres = await _db.Prescriptions.Include(p => p.Items).ThenInclude(i => i.Medication).FirstOrDefaultAsync(p => p.Id == id);
        if (pres == null) return false;

        bool allDispensed = true;
        foreach (var item in pres.Items)
        {
            if (dispensedItemIds.Contains(item.Id) && !item.IsDispensed)
            {
                if (item.Medication.QuantityInStock > 0)
                {
                    item.IsDispensed = true;
                    item.Medication.QuantityInStock--;
                }
                else
                {
                    allDispensed = false; // Couldn't dispense due to out of stock
                }
            }
            else if (!item.IsDispensed)
            {
                allDispensed = false;
            }
        }

        pres.Status = allDispensed ? "Completed" : "Completed (Missing Items)";
        pres.DispensedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<List<MedicationInventoryDto>> GetMedicationInventoryAsync()
    {
        return await _db.MedicationInventories
            .Select(m => new MedicationInventoryDto
            {
                Id = m.Id,
                Name = m.Name,
                Form = m.Form,
                Unit = m.Unit,
                QuantityInStock = m.QuantityInStock,
                IsAvailable = m.QuantityInStock > 0
            })
            .ToListAsync();
    }

    // ==========================================
    // ROOMS
    // ==========================================
    public async Task<List<RoomDto>> GetAllRoomsAsync()
    {
        return await _db.Rooms
            .Include(r => r.Patients)
            .ThenInclude(p => p.User)
            .Select(r => new RoomDto
            {
                Id = r.Id,
                RoomNumber = r.RoomNumber,
                Ward = r.Ward,
                LightOn = r.LightOn,
                NurseCallActive = r.NurseCallActive,
                AssignedPatients = r.Patients.Select(p => new PatientDto
                {
                    Id = p.Id,
                    UserId = p.UserId,
                    FullName = p.User.FullName,
                    Email = p.User.Email,
                    DateOfBirth = p.DateOfBirth,
                    Gender = p.Gender,
                    BloodType = p.BloodType,
                    Phone = p.Phone,
                    EmergencyContact = string.Empty,
                    AssignedRoomId = p.AssignedRoomId,
                    RoomNumber = r.RoomNumber
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<bool> AssignPatientToRoomAsync(int patientId, int roomId)
    {
        var patient = await _db.Patients.FindAsync(patientId);
        var room = await _db.Rooms.FindAsync(roomId);

        if (patient == null || room == null) return false;

        patient.AssignedRoomId = roomId;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UnassignPatientFromRoomAsync(int patientId)
    {
        var patient = await _db.Patients.FindAsync(patientId);
        if (patient == null) return false;

        patient.AssignedRoomId = null;
        await _db.SaveChangesAsync();
        return true;
    }
}
