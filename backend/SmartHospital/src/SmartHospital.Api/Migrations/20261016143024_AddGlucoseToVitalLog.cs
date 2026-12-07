using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SmartHospital.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddGlucoseToVitalLog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<float>(
                name: "Glucose",
                table: "VitalLogs",
                type: "real",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Glucose",
                table: "VitalLogs");
        }
    }
}
