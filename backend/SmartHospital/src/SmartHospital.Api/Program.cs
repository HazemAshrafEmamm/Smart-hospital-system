using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SmartHospital.Api.Data;
using SmartHospital.Api.Helpers;
using SmartHospital.Api.Hubs;
using SmartHospital.Api.Middleware;
using SmartHospital.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ===== Database =====
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ===== JWT Authentication =====
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };

    // Allow SignalR to receive JWT from query string
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization();

// ===== CORS (Open for local network) =====
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });

    // SignalR needs WithOrigins (not AllowAnyOrigin) when using credentials
    options.AddPolicy("SignalR", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// ===== Services =====
builder.Services.AddSingleton<JwtHelper>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IMedicalService, MedicalService>();
builder.Services.AddHostedService<SmartHospital.Api.Services.Background.MqttVitalsBackgroundService>();
builder.Services.AddSingleton<SmartHospital.Api.Services.Background.MqttSmartRoomService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<SmartHospital.Api.Services.Background.MqttSmartRoomService>());

// ===== Controllers & SignalR =====
builder.Services.AddControllers();
builder.Services.AddSignalR();

// ===== Bind to all interfaces =====
builder.WebHost.UseUrls("http://0.0.0.0:5100");

var app = builder.Build();

// ===== Middleware Pipeline =====
app.UseMiddleware<ExceptionMiddleware>();
app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// SignalR hubs will be mapped here in Day 3
// app.MapHub<AmbulanceHub>("/hubs/ambulance");
app.MapHub<VitalsHub>("/hubs/vitals").RequireCors("SignalR");
app.MapHub<SecurityHub>("/hubs/security").RequireCors("SignalR");
app.MapHub<SmartRoomHub>("/hubs/smart-room").RequireCors("SignalR");
// app.MapHub<AlertHub>("/hubs/alerts");
// app.MapHub<ParkingHub>("/hubs/parking");
// app.MapHub<NurseCallHub>("/hubs/nurse-call");

// ===== Auto-migrate database on startup =====
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

app.Run();
