# EAS Build APK — bypasses broken git shallow-clone on this monorepo (Windows).
$env:EAS_NO_VCS = "1"
eas build -p android --profile preview @args
