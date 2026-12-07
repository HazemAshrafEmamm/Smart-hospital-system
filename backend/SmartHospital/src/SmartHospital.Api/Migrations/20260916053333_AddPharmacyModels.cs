using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SmartHospital.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddPharmacyModels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Medications",
                table: "Prescriptions");

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Prescriptions",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20);

            migrationBuilder.CreateTable(
                name: "MedicationInventories",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Form = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Unit = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    QuantityInStock = table.Column<int>(type: "int", nullable: false),
                    LastRestocked = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MedicationInventories", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PrescriptionItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PrescriptionId = table.Column<int>(type: "int", nullable: false),
                    MedicationId = table.Column<int>(type: "int", nullable: false),
                    Instructions = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    IsDispensed = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PrescriptionItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PrescriptionItems_MedicationInventories_MedicationId",
                        column: x => x.MedicationId,
                        principalTable: "MedicationInventories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PrescriptionItems_Prescriptions_PrescriptionId",
                        column: x => x.PrescriptionId,
                        principalTable: "Prescriptions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "MedicationInventories",
                columns: new[] { "Id", "Form", "LastRestocked", "Name", "QuantityInStock", "Unit" },
                values: new object[,]
                {
                    { 1, "Tablet", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Paracetamol", 1000, "500mg" },
                    { 2, "Tablet", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Ibuprofen", 500, "400mg" },
                    { 3, "Capsule", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Amoxicillin", 300, "250mg" },
                    { 4, "Syrup", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Cough Syrup", 150, "150ml" },
                    { 5, "Tablet", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Vitamin C", 2000, "1000mg" },
                    { 6, "Capsule", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Omeprazole", 400, "20mg" },
                    { 7, "Injection", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Insulin Glargine", 100, "100 units/ml" },
                    { 8, "Tablet", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Aspirin", 0, "81mg" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_PrescriptionItems_MedicationId",
                table: "PrescriptionItems",
                column: "MedicationId");

            migrationBuilder.CreateIndex(
                name: "IX_PrescriptionItems_PrescriptionId",
                table: "PrescriptionItems",
                column: "PrescriptionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PrescriptionItems");

            migrationBuilder.DropTable(
                name: "MedicationInventories");

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Prescriptions",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50);

            migrationBuilder.AddColumn<string>(
                name: "Medications",
                table: "Prescriptions",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }
    }
}
