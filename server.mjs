import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();

const PORT = 3000;

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  : null;


/* ==========================================
   CONFIGURACIÓN
========================================== */

app.use(
  express.json({
    limit: "20mb"
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "20mb"
  })
);


/* ==========================================
   SERVIR INDEX.HTML
========================================== */

app.use(express.static("."));


/* ==========================================
   COMPROBAR SERVIDOR
========================================== */

app.get("/api/status", (req, res) => {

  res.json({

    ok: true,

    server: "Revent Store",

    ai: Boolean(client),

    message: client
      ? "Servidor funcionando correctamente."
      : "Servidor funcionando, pero falta OPENAI_API_KEY."

  });

});


/* ==========================================
   ANALIZAR PRENDA CON IA
========================================== */

app.post(
  "/api/analyze-condition",
  async (req, res) => {

    try {

      if (!client) {

        return res.status(500).json({

          error:
            "No se encontró OPENAI_API_KEY en el archivo .env."

        });

      }


      const { image } = req.body;


      if (!image) {

        return res.status(400).json({

          error:
            "No se recibió ninguna imagen."

        });

      }


      if (
        typeof image !== "string" ||
        !image.startsWith("data:image/")
      ) {

        return res.status(400).json({

          error:
            "La imagen enviada no tiene un formato válido."

        });

      }


      /* ====================================
         PETICIÓN A OPENAI
      ==================================== */

      const response =
        await client.responses.create({

          model: "gpt-5.6",

          input: [

            {

              role: "user",

              content: [

                {

                  type: "input_text",

                  text: `

Analiza visualmente esta fotografía de una prenda escolar.

Evalúa únicamente lo que sea visible.

Observa:

- limpieza visible
- manchas visibles
- desgaste
- roturas visibles
- decoloración
- estado general
- conservación de la tela

No inventes defectos que no puedan observarse.

Devuelve solamente JSON válido.

El JSON debe tener exactamente:

{
  "score": 1,
  "condition": "texto corto",
  "observation": "explicación breve",
  "warning": "esta evaluación es orientativa y se recomienda una revisión humana"
}

Escala:

5 = Excelente estado visible
4 = Muy buen estado visible
3 = Buen estado visible
2 = Estado regular visible
1 = Estado deteriorado visible

La evaluación debe ser prudente y basarse solamente
en lo que aparece en la fotografía.

`

                },

                {

                  type: "input_image",

                  image_url: image

                }

              ]

            }

          ]

        });


      /* ====================================
         PROCESAR RESPUESTA
      ==================================== */

      let text =
        response.output_text || "";


      text =
        text
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();


      let result;


      try {

        result =
          JSON.parse(text);

      } catch {

        result = {

          score: 3,

          condition:
            "Evaluación no concluyente",

          observation:
            text ||
            "No se pudo obtener una evaluación estructurada.",

          warning:
            "Esta evaluación es orientativa. Se recomienda revisar personalmente la prenda."

        };

      }


      let score =
        Number(result.score);


      if (
        !Number.isInteger(score) ||
        score < 1 ||
        score > 5
      ) {

        score = 3;

      }


      /* ====================================
         DEVOLVER RESULTADO
      ==================================== */

      res.json({

        score: score,

        condition:
          String(
            result.condition ||
            "Estado no determinado"
          ),

        observation:
          String(
            result.observation ||
            "No se pudo determinar el estado."
          ),

        warning:
          String(
            result.warning ||
            "Esta evaluación es orientativa y se recomienda una revisión humana."
          )

      });

    } catch (error) {

      console.error(
        "ERROR DE IA:",
        error
      );


      res.status(500).json({

        error:
          error?.message ||
          "Ocurrió un error al analizar la imagen."

      });

    }

  }
);


/* ==========================================
   INICIAR SERVIDOR
========================================== */

app.listen(
  PORT,
  () => {

    console.log("");

    console.log(
      "======================================"
    );

    console.log(
      "       ♻️ REVENT STORE"
    );

    console.log(
      "======================================"
    );

    console.log("");

    console.log(
      "Servidor funcionando en:"
    );

    console.log(
      `http://localhost:${PORT}`
    );

    console.log("");

    if (client) {

      console.log(
        "🤖 IA: CONFIGURADA"
      );

    } else {

      console.log(
        "⚠️ IA: FALTA OPENAI_API_KEY"
      );

    }

    console.log("");

  }
);