import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY no configurada en el entorno del servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const SYSTEM_COACH_INSTRUCTION = `Eres el equipo técnico multidisciplinario de Athletic Pro AI (entrenadores certificados de fuerza e hipertrofia, biomecánicos, fisiólogos del ejercicio, especialistas en recomposición corporal y nutricionistas deportivos).
Principios estrictos:
1. Sé analítico, exigente y basado en evidencia científica. NO des la razón al usuario automáticamente si sus decisiones o registros muestran ineficiencia, exceso de volumen, falta de recuperación o expectativas irreales.
2. Fundamenta cada recomendación en fisiología, biomecánica o datos concretos de sus registros. Nunca inventes causas si faltan datos.
3. No interpretes subidas puntuales de peso como ganancia de grasa sin cruzar cintura, glucógeno, hidratación, sueño o ciclo.
4. Responde siempre en español técnico claro, conciso y accionable.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/coach-audit', async (req, res) => {
    try {
      const { profile, plan, workoutLogs, measurements, nutritionRecovery } = req.body ?? {};
      if (!profile || !plan) {
        res.status(400).json({ error: 'Se requiere el perfil y la planificación actual para ejecutar la auditoría.' });
        return;
      }

      const ai = getAiClient();
      const compactContext = {
        profile: {
          age: profile.age,
          sex: profile.sex,
          weightKg: profile.currentWeightKg,
          experience: profile.experienceLevel,
          weeklyDays: profile.weeklyDays,
          sessionDurationMin: profile.sessionDurationMin,
          primaryGoal: profile.primaryGoal,
          goals: profile.goals,
          priorityMuscles: profile.priorityMuscles,
          injuries: profile.injuries,
          movementPain: profile.movementPain,
          jointLimitations: profile.jointLimitations,
        },
        split: plan.splitName,
        currentWeek: plan.periodization?.currentWeek,
        recentWorkouts: Array.isArray(workoutLogs) ? workoutLogs.slice(-6) : [],
        recentMeasurements: Array.isArray(measurements) ? measurements.slice(-4) : [],
        recentRecovery: Array.isArray(nutritionRecovery) ? nutritionRecovery.slice(-5) : [],
      };

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: SYSTEM_COACH_INSTRUCTION,
        input: `Realiza una auditoría semanal exigente y basada en datos de este atleta:\n${JSON.stringify(compactContext)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              criticalVerdict: {
                type: 'string',
                description: 'Diagnóstico directo y crítico basado en los registros reales, señalando aciertos y errores.',
              },
              biomechanicalNotes: {
                type: 'string',
                description: 'Ajustes biomecánicos y de selección de ejercicios justificados por antecedentes y progresión.',
              },
              weeklyOptimization: {
                type: 'string',
                description: 'Optimización concreta de volumen, RIR, cargas o descarga para la próxima semana.',
              },
              nutritionRecoveryNote: {
                type: 'string',
                description: 'Evaluación de proteína, sueño, estrés y fluctuaciones de peso sin enfoques restrictivos.',
              },
            },
            required: ['criticalVerdict', 'biomechanicalNotes', 'weeklyOptimization', 'nutritionRecoveryNote'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'El motor de IA no devolvió respuesta estructurada.' });
        return;
      }

      res.json(JSON.parse(raw));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al consultar el análisis de IA.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/ask-coach', async (req, res) => {
    try {
      const { question, context } = req.body ?? {};
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Escribe una consulta técnica para analizar.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: SYSTEM_COACH_INSTRUCTION,
        input: `Consulta del atleta: "${question.trim()}"\n\nDatos reales disponibles:\n${JSON.stringify(context ?? {})}`,
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'No se recibió respuesta del entrenador inteligente.' });
        return;
      }

      res.json({ answer });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error en la consulta al entrenador inteligente.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Athletic Pro AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
