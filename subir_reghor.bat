@echo off
rem Doble clic: guarda lo local (commit), trae lo de GitHub (pull) y sube todo (push).
rem Nunca sobrescribe GitHub a la fuerza. El detalle queda en subir_reghor_log.txt.

rem El pull puede actualizar este mismo fichero mientras se ejecuta, y eso
rem confunde a Windows. Por eso se trabaja desde una copia temporal.
if "%~1"=="__copia" goto INICIO
set "REGHOR_LOG=%~dp0subir_reghor_log.txt"
copy /y "%~f0" "%TEMP%\subir_reghor_copia.bat" >nul
if errorlevel 1 (
    echo ERROR: no se pudo crear la copia temporal en %TEMP%.
    timeout /t 60
    exit /b 1
)
"%TEMP%\subir_reghor_copia.bat" __copia

:INICIO
setlocal
set "REPO_DIR=C:\Users\jaman\Documents\PROYECTOS\REGHOR"
set "REPO_URL=https://github.com/jamanteiga/REGHOR.git"
set "LOG_FILE=%REGHOR_LOG%"
set "RESULTADO=0"
set "INTENTO=1"

echo ===== %date% %time% ===== > "%LOG_FILE%"

cd /d "%REPO_DIR%"
if errorlevel 1 (
    set "MOTIVO=no se pudo entrar en la carpeta %REPO_DIR%"
    goto ERROR
)

if not exist ".git" (
    git init >> "%LOG_FILE%" 2>&1
    git symbolic-ref HEAD refs/heads/main >> "%LOG_FILE%" 2>&1
)
git remote get-url origin >nul 2>&1
if errorlevel 1 git remote add origin "%REPO_URL%" >> "%LOG_FILE%" 2>&1

set "RAMA="
for /f "delims=" %%r in ('git symbolic-ref --short HEAD') do set "RAMA=%%r"
if not "%RAMA%"=="main" (
    set "MOTIVO=la carpeta no esta en la rama main"
    goto ERROR
)
if exist ".git\MERGE_HEAD" (
    set "MOTIVO=hay una mezcla anterior a medias en la carpeta"
    goto ERROR
)

echo [1/3] Guardando los cambios locales...
echo --- Commit >> "%LOG_FILE%"
rem El registro cambia en cada ejecucion: no debe ir al repositorio.
git rm --cached --quiet --ignore-unmatch subir_reghor_log.txt >> "%LOG_FILE%" 2>&1
git add -A >> "%LOG_FILE%" 2>&1
if errorlevel 1 (
    set "MOTIVO=no se pudieron preparar los ficheros"
    goto ERROR
)
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "Actualizacion automatica REGHOR %date% %time%" >> "%LOG_FILE%" 2>&1
    if errorlevel 1 (
        set "MOTIVO=no se pudo crear el commit"
        goto ERROR
    )
) else (
    echo No hay cambios locales nuevos. >> "%LOG_FILE%"
)

:TRAER
echo [2/3] Trayendo lo que haya nuevo en GitHub...
echo --- Pull >> "%LOG_FILE%"
git fetch origin main >> "%LOG_FILE%" 2>&1
if errorlevel 1 (
    set "MOTIVO=no se pudo leer GitHub. Revisa la conexion o el inicio de sesion"
    goto ERROR
)
git merge --no-edit --allow-unrelated-histories FETCH_HEAD >> "%LOG_FILE%" 2>&1
if not errorlevel 1 goto SUBIR

rem La misma linea cambio en los dos sitios: en esas lineas gana la copia local.
rem La version de GitHub sigue guardada en el historial.
echo AVISO: estos ficheros chocan. En las lineas que chocan gana tu copia local: >> "%LOG_FILE%"
git diff --name-only --diff-filter=U >> "%LOG_FILE%" 2>&1
git merge --abort >> "%LOG_FILE%" 2>&1
git merge --no-edit --allow-unrelated-histories -X ours FETCH_HEAD >> "%LOG_FILE%" 2>&1
if errorlevel 1 (
    rem Todo lo local ya esta en un commit: se vuelve a el para no dejar nada a medias.
    git reset --hard HEAD >> "%LOG_FILE%" 2>&1
    set "MOTIVO=no se pudieron juntar los cambios locales con los de GitHub"
    goto ERROR
)
set "RESULTADO=2"

:SUBIR
echo [3/3] Subiendo a GitHub...
echo --- Push >> "%LOG_FILE%"
git push origin main >> "%LOG_FILE%" 2>&1
if not errorlevel 1 goto BIEN
rem Si GitHub cambio justo ahora, se trae de nuevo y se reintenta una vez.
if "%INTENTO%"=="1" (
    set "INTENTO=2"
    goto TRAER
)
set "MOTIVO=no se pudo subir a GitHub. Revisa la conexion o el inicio de sesion"

:ERROR
echo ERROR: %MOTIVO%. >> "%LOG_FILE%"
echo ===== Fin: %date% %time% ===== >> "%LOG_FILE%"
echo.
echo ERROR: %MOTIVO%.
echo No se ha subido nada. Tus ficheros siguen en tu carpeta.
echo Detalle en %LOG_FILE%
timeout /t 60
exit 1

:BIEN
echo Subida completada correctamente. >> "%LOG_FILE%"
echo ===== Fin: %date% %time% ===== >> "%LOG_FILE%"
echo Listo: todo guardado y subido.
if "%RESULTADO%"=="2" (
    echo AVISO: habia cambios que chocaban y ha ganado tu copia local.
    echo Detalle en %LOG_FILE%
    timeout /t 60
) else (
    timeout /t 5
)
exit 0
