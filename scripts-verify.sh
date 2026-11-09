#!/usr/bin/env bash
# Compile and run every reference solution against its sample (Java and C#).
set -u
export PATH="/home/box/jdk/jdk-21.0.13+9/bin:/home/box/.dotnet:$PATH"
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
ROOT="$(cd "$(dirname "$0")" && pwd)/handson-solutions"
WORK=/tmp/hs-verify
LIB=/tmp/hs-lib
mkdir -p "$WORK" "$LIB"
fail=0
for dir in "$ROOT"/*/; do
  id=$(basename "$dir")
  [ -n "${ONLY:-}" ] && [ "$ONLY" != "$id" ] && continue
  for lang in java cs; do
    run="$WORK/$id-$lang"; rm -rf "$run"; mkdir -p "$run"
    cp -r "$dir"/fixtures/. "$run"/ 2>/dev/null || true
    if [ "$lang" = java ]; then
      [ -f "$dir/Main.java" ] || { echo "MISSING $id Main.java"; fail=1; continue; }
      mkdir -p "$run/out"
      if ! javac -cp "$LIB/*" -d "$run/out" "$dir/Main.java" 2> "$run/compile.err"; then echo "COMPILE FAIL $id java"; cat "$run/compile.err"; fail=1; continue; fi
      (cd "$run" && java -cp "out:$LIB/*" Main < "$dir/sample.in" > actual.out 2> run.err)
    else
      [ -f "$dir/Program.cs" ] || { echo "MISSING $id Program.cs"; fail=1; continue; }
      pkg=""
      grep -q "Microsoft.Data.Sqlite" "$dir/Program.cs" && pkg='<ItemGroup><PackageReference Include="Microsoft.Data.Sqlite" Version="8.0.11" /></ItemGroup>'
      cat > "$run/p.csproj" <<XML
<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><Nullable>enable</Nullable><ImplicitUsings>disable</ImplicitUsings><TreatWarningsAsErrors>false</TreatWarningsAsErrors><EnableDefaultCompileItems>false</EnableDefaultCompileItems></PropertyGroup><ItemGroup><Compile Include="$dir/Program.cs" /></ItemGroup>$pkg</Project>
XML
      if ! dotnet build "$run/p.csproj" -o "$run/bin" -v q -nologo > "$run/compile.err" 2>&1; then echo "COMPILE FAIL $id cs"; grep -E "error" "$run/compile.err" | head -20; fail=1; continue; fi
      (cd "$run" && dotnet bin/p.dll < "$dir/sample.in" > actual.out 2> run.err)
    fi
    if diff -u "$dir/sample.out" "$run/actual.out" > "$run/diff.txt"; then
      echo "OK   $id $lang"
    else
      echo "DIFF $id $lang"; cat "$run/diff.txt"; cat "$run/run.err" | head -5; fail=1
    fi
    if [ -f "$dir/expect-files.txt" ]; then
      while IFS='|' read -r f expected; do
        [ -z "$f" ] && continue
        got=$(cat "$run/$f" 2>/dev/null | tr '\n' '~')
        [ "$got" = "$expected" ] || { echo "FILE DIFF $id $lang $f: got [$got] want [$expected]"; fail=1; }
      done < "$dir/expect-files.txt"
    fi
  done
done
exit $fail
