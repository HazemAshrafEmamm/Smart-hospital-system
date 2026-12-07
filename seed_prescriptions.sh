#!/bin/bash
# Login as doctor
RESPONSE=$(curl -s -X POST -H "Content-Type: application/json" -d '{"email":"doctor@hospital.com","password":"123456"}' http://localhost:5100/api/auth/login)
TOKEN=$(echo $RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# Create prescription 1
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "patientId": 1,
  "doctorId": 1,
  "medicationName": "Amoxicillin 500mg",
  "dosage": "1 pill every 8 hours",
  "instructions": "Take after meals"
}' http://localhost:5100/api/medical/prescriptions

# Create prescription 2
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "patientId": 2,
  "doctorId": 1,
  "medicationName": "Lisinopril 10mg",
  "dosage": "1 pill daily",
  "instructions": "Take in the morning"
}' http://localhost:5100/api/medical/prescriptions

echo "Done"
