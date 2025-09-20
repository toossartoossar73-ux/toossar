# Run frontend (Vite) on port 5174 and backend concurrently
param(
  [int]$Port = 5174
)

# Start Backend
Start-Process -WindowStyle Minimized -FilePath npm.cmd -ArgumentList 'run','dev','--prefix','c:\Users\Toossar\Desktop\gecometo_-_complete_business_management_system_ue130o_alphaproject\backend'

# Start Frontend (Vite) on custom port
Start-Process -WindowStyle Minimized -FilePath npm.cmd -WorkingDirectory 'c:\Users\Toossar\Desktop\gecometo_-_complete_business_management_system_ue130o_alphaproject' -ArgumentList 'run','dev','--','--port',"$Port"

Write-Host "Frontend is starting on http://localhost:$Port"
Write-Host "Backend is starting on http://localhost:5001"