using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SmartHospital.Api.Migrations
{
    /// <inheritdoc />
    public partial class UpdateSeedDataForTodayV2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "Appointments",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "MeetingLink", "Notes", "Status" },
                values: new object[] { null, "Old checkup", "Completed" });

            migrationBuilder.InsertData(
                table: "Appointments",
                columns: new[] { "Id", "DoctorId", "MeetingLink", "Notes", "PatientId", "ScheduledAt", "Status", "Type" },
                values: new object[,]
                {
                    { 2, 1, null, "Follow-up checkup", 1, new DateTime(2026, 9, 16, 13, 0, 0, 0, DateTimeKind.Utc), "Scheduled", "Outpatient" },
                    { 3, 1, "https://meet.google.com/abc-defg-hij", "Telehealth review", 1, new DateTime(2026, 9, 16, 15, 0, 0, 0, DateTimeKind.Utc), "Scheduled", "Online" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Appointments",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Appointments",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.UpdateData(
                table: "Appointments",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "MeetingLink", "Notes", "Status" },
                values: new object[] { "https://meet.google.com/abc-defg-hij", "Follow-up checkup", "Scheduled" });
        }
    }
}
