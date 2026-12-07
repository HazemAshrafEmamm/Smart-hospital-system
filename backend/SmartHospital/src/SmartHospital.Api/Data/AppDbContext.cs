using Microsoft.EntityFrameworkCore;
using SmartHospital.Api.Models.Domain;

namespace SmartHospital.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<VitalLog> VitalLogs => Set<VitalLog>();
    public DbSet<AttendanceLog> AttendanceLogs => Set<AttendanceLog>();
    public DbSet<ParkingSlot> ParkingSlots => Set<ParkingSlot>();
    public DbSet<PpeLog> PpeLogs => Set<PpeLog>();
    public DbSet<MedicationInventory> MedicationInventories => Set<MedicationInventory>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ===== User =====
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.FullName).HasMaxLength(150).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(200).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
            entity.Property(u => u.Role).HasMaxLength(20).IsRequired();
        });

        // ===== Patient =====
        modelBuilder.Entity<Patient>(entity =>
        {
            entity.HasIndex(p => p.NationalId).IsUnique();
            entity.Property(p => p.NationalId).HasMaxLength(20).IsRequired();
            entity.Property(p => p.Gender).HasMaxLength(10);
            entity.Property(p => p.BloodType).HasMaxLength(5);
            entity.Property(p => p.Phone).HasMaxLength(20);
            entity.Property(p => p.Address).HasMaxLength(300);

            entity.HasOne(p => p.User)
                .WithOne(u => u.Patient)
                .HasForeignKey<Patient>(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(p => p.AssignedRoom)
                .WithMany(r => r.Patients)
                .HasForeignKey(p => p.AssignedRoomId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ===== Doctor =====
        modelBuilder.Entity<Doctor>(entity =>
        {
            entity.Property(d => d.Specialization).HasMaxLength(100).IsRequired();
            entity.Property(d => d.LicenseNumber).HasMaxLength(50).IsRequired();

            entity.HasOne(d => d.User)
                .WithOne(u => u.Doctor)
                .HasForeignKey<Doctor>(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ===== Appointment =====
        modelBuilder.Entity<Appointment>(entity =>
        {
            entity.Property(a => a.Type).HasMaxLength(20).IsRequired();
            entity.Property(a => a.Status).HasMaxLength(20).IsRequired();
            entity.Property(a => a.MeetingLink).HasMaxLength(500);
            entity.Property(a => a.Notes).HasMaxLength(1000);

            entity.HasOne(a => a.Patient)
                .WithMany(p => p.Appointments)
                .HasForeignKey(a => a.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(a => a.Doctor)
                .WithMany(d => d.Appointments)
                .HasForeignKey(a => a.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ===== Prescription =====
        modelBuilder.Entity<Prescription>(entity =>
        {
            entity.Property(p => p.Status).HasMaxLength(50).IsRequired();

            entity.HasOne(p => p.Appointment)
                .WithOne(a => a.Prescription)
                .HasForeignKey<Prescription>(p => p.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(p => p.Doctor)
                .WithMany()
                .HasForeignKey(p => p.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(p => p.Patient)
                .WithMany()
                .HasForeignKey(p => p.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(p => p.Items)
                .WithOne(i => i.Prescription)
                .HasForeignKey(i => i.PrescriptionId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ===== PrescriptionItem =====
        modelBuilder.Entity<PrescriptionItem>(entity =>
        {
            entity.Property(i => i.Instructions).HasMaxLength(500);

            entity.HasOne(i => i.Medication)
                .WithMany()
                .HasForeignKey(i => i.MedicationId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ===== MedicationInventory =====
        modelBuilder.Entity<MedicationInventory>(entity =>
        {
            entity.Property(m => m.Name).HasMaxLength(200).IsRequired();
            entity.Property(m => m.Form).HasMaxLength(50).IsRequired();
            entity.Property(m => m.Unit).HasMaxLength(50);
        });

        // ===== Room =====
        modelBuilder.Entity<Room>(entity =>
        {
            entity.Property(r => r.RoomNumber).HasMaxLength(10).IsRequired();
            entity.Property(r => r.Ward).HasMaxLength(50).IsRequired();
        });

        // ===== VitalLog =====
        modelBuilder.Entity<VitalLog>(entity =>
        {
            entity.Property(v => v.AmbulanceId).HasMaxLength(20);

            entity.HasOne(v => v.Patient)
                .WithMany(p => p.VitalLogs)
                .HasForeignKey(v => v.PatientId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ===== AttendanceLog =====
        modelBuilder.Entity<AttendanceLog>(entity =>
        {
            entity.Property(a => a.Method).HasMaxLength(20);

            entity.HasOne(a => a.User)
                .WithMany(u => u.AttendanceLogs)
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ===== ParkingSlot =====
        modelBuilder.Entity<ParkingSlot>(entity =>
        {
            entity.Property(p => p.SlotNumber).HasMaxLength(10).IsRequired();
        });

        // ===== PpeLog =====
        modelBuilder.Entity<PpeLog>(entity =>
        {
            entity.Property(p => p.AccessDecision).HasMaxLength(10).IsRequired();
            entity.Property(p => p.CameraLocation).HasMaxLength(100);
        });

        // ============================================================
        // SEED DATA
        // ============================================================
        // Password: 123456 → Pre-computed BCrypt hash (static to avoid EF Core dynamic value warning)
        // Generated via: BCrypt.Net.BCrypt.HashPassword("123456")
        const string passwordHash = "$2a$11$i1bdOikrihL1dt93zBwHceqpGHxMn95pQNTXS/bBKoSu7SLW4CWBC";

        // --- Users ---
        modelBuilder.Entity<User>().HasData(
            new User { Id = 1, FullName = "System Admin", Email = "admin@hospital.com", PasswordHash = passwordHash, Role = "Admin", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true, RfidUid = "22 49 11 03" },
            new User { Id = 2, FullName = "Dr. Ahmed Hassan", Email = "doctor@hospital.com", PasswordHash = passwordHash, Role = "Doctor", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true, RfidUid = "2E AD 0B 03" },
            new User { Id = 3, FullName = "Nurse Sara Ali", Email = "nurse@hospital.com", PasswordHash = passwordHash, Role = "Nurse", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true, RfidUid = "84 86 1B 03" },
            new User { Id = 4, FullName = "Pharm. Mohamed Youssef", Email = "pharmacist@hospital.com", PasswordHash = passwordHash, Role = "Pharmacist", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true, RfidUid = "F3 2C B8 D9" },
            new User { Id = 5, FullName = "Patient Fatma Khaled", Email = "patient@hospital.com", PasswordHash = passwordHash, Role = "Patient", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true },
            new User { Id = 6, FullName = "Dr. Layla Mostafa", Email = "doctor2@hospital.com", PasswordHash = passwordHash, Role = "Doctor", CreatedAt = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc), IsActive = true }
        );

        // --- Doctors ---
        modelBuilder.Entity<Doctor>().HasData(
            new Doctor { Id = 1, UserId = 2, Specialization = "Cardiology", LicenseNumber = "DOC-2024-001" },
            new Doctor { Id = 2, UserId = 6, Specialization = "General Medicine", LicenseNumber = "DOC-2024-002" }
        );

        // --- Patient ---
        modelBuilder.Entity<Patient>().HasData(
            new Patient { Id = 1, UserId = 5, NationalId = "29901011234567", DateOfBirth = new DateTime(1999, 1, 1, 0, 0, 0, DateTimeKind.Utc), Gender = "Female", BloodType = "A+", Phone = "01012345678", Address = "Cairo, Egypt", AssignedRoomId = 1 }
        );

        // --- Rooms ---
        modelBuilder.Entity<Room>().HasData(
            new Room { Id = 1, RoomNumber = "101", Ward = "Ward A", LightOn = false, NurseCallActive = false },
            new Room { Id = 2, RoomNumber = "102", Ward = "Ward A", LightOn = false, NurseCallActive = false },
            new Room { Id = 3, RoomNumber = "201", Ward = "Ward B", LightOn = false, NurseCallActive = false },
            new Room { Id = 4, RoomNumber = "202", Ward = "Ward B", LightOn = false, NurseCallActive = false },
            new Room { Id = 5, RoomNumber = "301", Ward = "ICU", LightOn = false, NurseCallActive = false }
        );

        // --- Parking Slots ---
        modelBuilder.Entity<ParkingSlot>().HasData(
            new ParkingSlot { Id = 1, SlotNumber = "P1", IsOccupied = false, LastUpdated = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new ParkingSlot { Id = 2, SlotNumber = "P2", IsOccupied = false, LastUpdated = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new ParkingSlot { Id = 3, SlotNumber = "P3", IsOccupied = true, LastUpdated = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new ParkingSlot { Id = 4, SlotNumber = "P4", IsOccupied = false, LastUpdated = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new ParkingSlot { Id = 5, SlotNumber = "P5", IsOccupied = true, LastUpdated = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) }
        );

        // --- Medications ---
        modelBuilder.Entity<MedicationInventory>().HasData(
            new MedicationInventory { Id = 1, Name = "Paracetamol", Form = "Tablet", Unit = "500mg", QuantityInStock = 1000, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 2, Name = "Ibuprofen", Form = "Tablet", Unit = "400mg", QuantityInStock = 500, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 3, Name = "Amoxicillin", Form = "Capsule", Unit = "250mg", QuantityInStock = 300, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 4, Name = "Cough Syrup", Form = "Syrup", Unit = "150ml", QuantityInStock = 150, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 5, Name = "Vitamin C", Form = "Tablet", Unit = "1000mg", QuantityInStock = 2000, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 6, Name = "Omeprazole", Form = "Capsule", Unit = "20mg", QuantityInStock = 400, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 7, Name = "Insulin Glargine", Form = "Injection", Unit = "100 units/ml", QuantityInStock = 100, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new MedicationInventory { Id = 8, Name = "Aspirin", Form = "Tablet", Unit = "81mg", QuantityInStock = 0, LastRestocked = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) }
        );

        // --- Sample Appointments (Static dates to avoid EF Core warning) ---
        var today = new DateTime(2026, 9, 16, 12, 0, 0, DateTimeKind.Utc);
        modelBuilder.Entity<Appointment>().HasData(
            new Appointment { Id = 1, PatientId = 1, DoctorId = 1, ScheduledAt = new DateTime(2024, 9, 20, 10, 0, 0, DateTimeKind.Utc), Type = "Outpatient", Status = "Completed", Notes = "Old checkup" },
            new Appointment { Id = 2, PatientId = 1, DoctorId = 1, ScheduledAt = today.AddHours(1), Type = "Outpatient", Status = "Scheduled", Notes = "Follow-up checkup" },
            new Appointment { Id = 3, PatientId = 1, DoctorId = 1, ScheduledAt = today.AddHours(3), Type = "Online", Status = "Scheduled", MeetingLink = "https://meet.google.com/abc-defg-hij", Notes = "Telehealth review" }
        );
    }
}
