const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

// Configuraciones que pondrás en el Hosting (Render)
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN; 
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_ID = process.env.PHONE_ID;

// 1. Verificación del Webhook para Meta
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token === VERIFY_TOKEN) {
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

// 2. Recepción de mensajes
app.post('/webhook', async (req, res) => {
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
        const entry = body.entry[0].changes[0].value;
        
        // Si el cliente envía un texto o presiona un botón
        if (entry.messages && entry.messages[0]) {
            const from = entry.messages[0].from;
            const messageType = entry.messages[0].type;

            if (messageType === 'text') {
                await enviarMenuPrincipal(from);
            } 
            else if (messageType === 'interactive') {
                const responseId = entry.messages[0].interactive.button_reply.id;
                await manejarRespuestaBoton(from, responseId);
            }
        }
        res.sendStatus(200);
    } else {
        res.sendStatus(404);
    }
});

// 3. Función para enviar el Menú con Botones
async function enviarMenuPrincipal(numero) {
    const url = `https://graph.facebook.com/v18.0/${PHONE_ID}/messages`;
    const data = {
        messaging_product: "whatsapp",
        to: numero,
        type: "interactive",
        interactive: {
            type: "button",
            header: { type: "text", text: "Sensaciones Boutique Xpress 💎" },
            body: { text: "¡Hola! Bienvenido. ¿Cómo podemos encender tu chispa hoy?" },
            footer: { text: "Privacidad y discreción total" },
            action: {
                buttons: [
                    { type: "reply", reply: { id: "cat", title: "📖 Ver Catálogo" } },
                    { type: "reply", reply: { id: "web", title: "🌐 Visitar Página" } },
                    { type: "reply", reply: { id: "app", title: "📲 Descargar App" } }
                ]
            }
        }
    };
    try {
        await axios.post(url, data, { headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` } });
    } catch (error) { console.error("Error enviando menú", error.response.data); }
}

// 4. Lógica de qué responder a cada botón
async function manejarRespuestaBoton(numero, id) {
    let textoRespuesta = "";
    if (id === "cat") textoRespuesta = "Aquí tienes nuestro catálogo digital 📖: [LINK_A_TU_PDF]";
    if (id === "web") textoRespuesta = "Visita nuestra página oficial 🌐: [LINK_A_TU_FACEBOOK]";
    if (id === "app") textoRespuesta = "¡Excelente! Descarga nuestra App propia aquí 📲: [LINK_DE_TU_APP]";

    const url = `https://graph.facebook.com/v18.0/${PHONE_ID}/messages`;
    await axios.post(url, {
        messaging_product: "whatsapp",
        to: numero,
        text: { body: textoRespuesta }
    }, { headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` } });
}

app.listen(PORT, () => console.log(`Servidor activo en puerto ${PORT}`));