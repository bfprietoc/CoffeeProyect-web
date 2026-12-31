---
name: release
description: Cortar una release de CoffeeProyect / CoffeeProyect-web — trabajo en feature/* desde develop, PR a develop, y releases develop→main con tag semver. Usar cuando el usuario pida "hacer release", "subir a main", "etear versión", "sacar vX.Y.Z" o similar. No sustituye la aprobación explícita del dueño para tocar main.
---

# Release y flujo de ramas — CoffeeProyect-web y CoffeeProyect

Ambos repos siguen el mismo flujo. Esta skill vive en el repo web pero rige
también para el backend.

**Regla de oro**: nunca se commitea directamente en `develop` ni en `main`.
Todo cambio entra por una rama `feature/<nombre-del-cambio>` salida de
`develop`, y las releases salen de `develop` hacia `main`.

**Requisito previo para release**: aprobación explícita del dueño. Si aún no
la dio, prepara todo hasta el PR y pregunta antes del merge.

## Flujo de trabajo diario (cada cambio)

1. **Partir siempre de `develop` al día**:

   ```bash
   git fetch origin --prune
   git checkout develop && git pull --ff-only
   ```

2. **Crear la rama del cambio** (naming `feature/<slug>`; `fix/` y `docs/`
   también válidos si el cambio es menor):

   ```bash
   git checkout -b feature/<nombre-del-cambio>
   ```

3. Commitear en la rama, subir, y **PR contra `develop`** (no contra `main`):

   ```bash
   git push -u origin feature/<nombre-del-cambio>
   gh pr create --base develop --head feature/<nombre-del-cambio> ...
   ```

4. Esperar CI (`quality` + `e2e` en web; `go test` en backend), merge **squash**
   a `develop` y borrar la rama (local y remota):

   ```bash
   gh pr merge <N> --squash
   git push origin --delete feature/<nombre-del-cambio>
   git branch -D feature/<nombre-del-cambio>
   ```

Así `develop` queda lineal y siempre contiene todo lo que saldrá en la
siguiente release.

## Release (develop → main)

1. **Verificar que `develop` está verde y contiene `main`**:

   ```bash
   git fetch origin
   git merge-base --is-ancestor origin/main origin/develop && echo ok
   git log --oneline origin/main..origin/develop   # qué sale en esta release
   ```

   En web además: `npx tsc --noEmit && npm test && npm run lint && npm run
   build`. En backend: `go build ./... && go test ./...`.

2. **PR de release** (base `main`, head `develop`):

   ```bash
   gh pr create --base main --head develop \
     --title "release: vX.Y.Z — <resumen>" \
     --body "<changelog: PRs incluidos, cambios notables, migraciones, env vars nuevas>"
   ```

3. **Esperar CI** en el PR. Si algo falla, diagnosticar y **no mergear**;
   arreglar en un `feature/*` nuevo hacia `develop` y volver a intentar.
   Poll real del rollup (los checks en cola aparecen con status vacío):

   ```bash
   for i in $(seq 1 40); do
     LINE=$(gh pr view <N> --json statusCheckRollup \
       -q '[.statusCheckRollup[] | (.conclusion // .status // "PENDING")] | join(" ")')
     echo "$LINE"; echo "$LINE" | grep -qE "PENDING|IN_PROGRESS|QUEUED" || break
     sleep 20
   done
   ```

4. **Merge squash a `main`** (nunca `--delete-branch`: el head es `develop`):

   ```bash
   gh pr merge <N> --squash --subject "release: vX.Y.Z — <resumen> (#<N>)"
   ```

5. **Tag semver en main**:

   ```bash
   git fetch origin
   git tag vX.Y.Z origin/main
   git push origin vX.Y.Z
   ```

6. **Sincronizar `develop` con la punta de `main`** — el squash hace que
   develop y main diverjan en historia; alinearlos acá evita conflictos
   fantasmas en la siguiente release:

   ```bash
   git push --force-with-lease origin origin/main:develop
   ```

7. **Docs de versión** (`README.md` bloque de estado, planes si aplica): por
   el flujo diario (rama `feature/*` o `docs/*` → PR a `develop`).

8. **Desplegar**: seguir la skill `deploy` (solo con aprobación del dueño).

## Reglas de main (ruleset `proteger-main`)

- PR requerido, CI `quality` + `e2e` en verde (política estricta: la rama debe
  estar al día con `main`).
- Sin force-push ni delete sobre `main`.
- Merge con `--admin` solo si el ruleset lo bloquea con todo verde (evaluación
  tardía de GitHub); preferir reintentar el merge normal unos segundos después.

## Pitfalls conocidos

- **Commitear en la rama equivocada**: antes de cada commit, `git branch
  --show-current` debe mostrar la rama `feature/*`, no `main`/`develop`.
- **`git reset --hard` con árbol sucio**: descarta cambios sin guardar. Antes
  de sincronizar, commitear o `git stash`.
- **Squash y conflictos fantasmas**: si un PR de release queda `CONFLICTING`
  sin razón visible, es divergencia de historia; resolver alineando `develop`
  con `main` (paso 6) y reintentando.
- **Piping de `gh pr merge`**: verificar siempre con
  `gh pr view <N> --json state,mergeable` y `git log origin/main`, no fiarse
  de la última línea de stdout.