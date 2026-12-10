---
name: release
description: Cortar una release de CoffeeProyect-web — PR develop→main, merge con rebase, tag semver y push. Usar cuando el usuario pida "hacer release", "subir a main", "etear versión", "sacar vX.Y.Z" o similar. No sustituye la aprobación explícita del dueño para tocar main.
---

# Release CoffeeProyect-web

Flujo de release: el trabajo vive en `develop`; una release lleva `develop` →
`main` vía PR (main está protegida por el ruleset `proteger-main`: PR
requerido, CI quality + e2e en verde, sin force-push ni delete).

**Requisito previo**: aprobación explícita del dueño. Si aún no la dio,
prepara todo hasta el PR y pregunta antes del merge.

## Pasos

1. **Verificar que `develop` está verde y sincronizado**:

   ```bash
   git fetch origin
   git log --oneline origin/main..origin/develop   # qué sale en esta release
   git checkout develop && git pull
   npx tsc --noEmit && npm test && npm run lint && npm run build
   ```

2. **Crear el PR de release** (base `main`, head `develop`):

   ```bash
   gh pr create --base main --head develop \
     --title "release: vX.Y.Z — <resumen>" \
     --body "<changelog: PRs incluidos, cambios notables, migraciones, env vars nuevas>"
   ```

3. **Esperar CI** (`quality` + `e2e`). Si algo falla, diagnosticar y **no
   mergear**; arreglar en la rama correspondiente y re-subir.

   ```bash
   for i in $(seq 1 25); do S=$(gh pr checks <N>); echo "$S" | grep -q pending || { echo "$S"; break; }; sleep 30; done
   ```

4. **Merge con rebase** (histórico lineal en main; `main` y `develop` deben
   terminar con el mismo contenido):

   ```bash
   gh pr merge <N> --rebase        # NUNCA --delete-branch (develop es head del PR)
   ```

5. **Tag semver en main**:

   ```bash
   git checkout main && git pull
   git tag vX.Y.Z
   git push origin main vX.Y.Z
   ```

6. **Actualizar docs de versión** (`README.md` bloque de estado, planes si
   aplica). Los commits de docs también van por PR a `develop`.

7. **Desplegar**: seguir la skill `deploy` (solo con aprobación del dueño).

## Versionado (semver práctico)

- **PATCH** (`v1.3.2`): fixes, ajustes visuales, docs.
- **MINOR** (`v1.4.0`): features nuevas retrocompatibles; también
  rediseños visuales grandes (así se marcó el mural en `v1.3.0`).
- **MAJOR**: breaking de API/contratos. Coordinate con el repo backend
  (`../CoffeeProyect`) si el contrato `/api` cambia.

## Backend (repo aparte)

El backend Go vive en `../CoffeeProyect` y tiene su propio flujo idéntico
(PR → develop → main, tags `vX.Y.Z` propios). Un release de web que dependa
de cambios de backend sale **después** del release del backend.

## Verificación post-release

```bash
git diff --stat origin/main origin/develop   # debe estar vacío (mismo contenido)
gh pr checks <release-N>                      # quality + e2e pass
```