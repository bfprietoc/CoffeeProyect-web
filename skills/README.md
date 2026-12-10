# Skills del proyecto

Skills de operación para CoffeeProyect/Beardtissan, en formato
[Agent Skills](https://agentskills.io/specification) (carpeta con `SKILL.md`).
Sirven para dos cosas:

1. **Automatización con agente**: Pi (y otros agentes compatibles) descubre
   estas skills a través del symlink `.agents/skills` → `skills/` de la raíz
   del repo. Cada skill se carga solo cuando la tarea coincide, o a mano con
   `/skill:<nombre>`.
2. **Guía manual**: todo `SKILL.md` es markdown con comandos exactos. Si en
   algún momento hay que desplegar a mano (o con un modelo más básico), basta
   seguir los pasos de la skill correspondiente.

## Skills disponibles

| Skill | Para qué |
|---|---|
| [`release`](release/SKILL.md) | Cortar una release: PR `develop`→`main`, merge, tag semver |
| [`deploy`](deploy/SKILL.md) | Desplegar en wake-agent (producción) y verificar |
| [`expose-public`](expose-public/SKILL.md) | Exponer la app a internet (Cloudflare Tunnel / ngrok) — decisión pendiente |

## Reglas transversales (aplican a todas)

- **wake-agent es crítico**: no tocar otros servicios de la máquina; el stack
  vive solo en `~/coffee/CoffeeProyect-web` + `../CoffeeProyect`.
- **Nunca imprimir valores de `.env`** (ni en chat, ni en logs, ni en commits).
  Listar nombres de variables sí está bien.
- **Nunca `gh pr merge --delete-branch` cuando la head del PR es `develop`**
  (borra la rama remota y rompe el flujo).
- **No hacer release/tag a `main` sin aprobación explícita** del dueño.
- Verificación mínima antes de cualquier release: `tsc --noEmit`, `npm test`,
  lint en 0, `npm run build` OK, CI de GitHub verde.

## Referencias relacionadas en la raíz del repo

- `DEPLOY.md` — infraestructura detallada (Caddy, Cloudflare, servicios)
- `MANUAL_GUIDE.md` — operación manual del producto
- `README.md` — estado del proyecto y versiones