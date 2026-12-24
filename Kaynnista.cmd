@echo off
rem Starts Retkivarusteet and opens it in the browser. Options are passed on to the program.
node "%~dp0src\main.js" %*
if errorlevel 1 pause
