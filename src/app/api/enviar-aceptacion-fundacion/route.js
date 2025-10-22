import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request) {
    try {
        const { email, nombreFundacion, passwordTemporal } = await request.json();

        // Validar datos
        if (!email || !nombreFundacion || !passwordTemporal) {
            return NextResponse.json(
                { error: 'Faltan datos requeridos' },
                { status: 400 }
            );
        }

        // Configurar transportador de nodemailer
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        // Contenido del correo
        const mailOptions = {
            from: `"Hachiko - Adopciones" <${process.env.SMTP_USER}>`,
            to: email,
            subject: '¡Solicitud de Fundación Aprobada! - Hachiko',
            html: `
                <!DOCTYPE html>
                <html lang="es">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Solicitud Aprobada</title>
                </head>
                <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
                        <tr>
                            <td align="center">
                                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                                    <!-- Header -->
                                                                        
                                    <!-- Body -->
                                    <tr>
                                        <td style="padding: 40px 30px;">
                                            <h2 style="color: #2B2A55; margin-top: 0;">Hola, ${nombreFundacion}</h2>
                                            
                                            <p style="color: #333333; line-height: 1.6; font-size: 16px;">
                                                Su solicitud para unirse a nuestra plataforma ha sido <strong style="color: #6AB9F7;">aprobada</strong>.
                                            </p>
                                            
                                            <p style="color: #333333; line-height: 1.6; font-size: 16px;">
                                                A continuación, encontrará sus credenciales de acceso:
                                            </p>
                                            
                                            <div style="background-color: #f8f9fa; border-left: 4px solid #6AB9F7; padding: 20px; margin: 20px 0; border-radius: 5px;">
                                                <p style="margin: 5px 0; color: #2B2A55;"><strong>Usuario:</strong> ${email}</p>
                                                <p style="margin: 5px 0; color: #2B2A55;"><strong>Contraseña temporal:</strong> <code style="background-color: #ffffff; padding: 5px 10px; border-radius: 3px; color: #E19B4C; font-size: 18px; font-weight: bold;">${passwordTemporal}</code></p>
                                            </div>
                                            
                                            <div style="background-color: #fff8dc; border-left: 4px solid #FFE68E; padding: 15px; margin: 20px 0; border-radius: 5px;">
                                                <p style="margin: 0; color: #2B2A55; font-size: 14px;">
                                                    ⚠️ <strong>Importante:</strong> Por su seguridad, le recomendamos cambiar esta contraseña temporal al iniciar sesión por primera vez.
                                                </p>
                                            </div>
                                             
                                            <p style="color: #333333; line-height: 1.6; font-size: 16px;">
                                                Estamos emocionados de trabajar juntos para encontrar hogares amorosos para los animales que necesitan una segunda oportunidad.
                                            </p>
                                            
                                            <p style="color: #333333; line-height: 1.6; font-size: 16px; margin-bottom: 0;">
                                                Si tiene alguna pregunta, no dude en contactarnos.
                                            </p>
                                        </td>
                                    </tr>
                                    
                                    <!-- Footer -->
                                    <tr>
                                        <td style="background-color: #2B2A55; padding: 20px; text-align: center;">
                                            <p style="margin: 0; color: #ffffff; font-size: 14px;">
                                                Equipo de Hachiko - Adopciones
                                            </p>
                                            <p style="margin: 5px 0 0 0; color: #FFE68E; font-size: 12px;">
                                                hachikoamigofiel@gmail.com
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
            `,
            text: `
Hola, ${nombreFundacion}

Su solicitud para unirse a nuestra plataforma ha sido aprobada.

Sus credenciales de acceso son:
Usuario: ${email}
Contraseña temporal: ${passwordTemporal}

IMPORTANTE: Por su seguridad, le recomendamos cambiar esta contraseña temporal al iniciar sesión por primera vez.

Estamos emocionados de trabajar juntos para encontrar hogares amorosos para los animales que necesitan una segunda oportunidad.

Si tiene alguna pregunta, no dude en contactarnos.

Equipo de Hachiko - Adopciones
hachikoamigofiel@gmail.com
            `,
        };

        // Enviar correo
        await transporter.sendMail(mailOptions);

        return NextResponse.json(
            { message: 'Correo enviado exitosamente' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error al enviar correo:', error);
        return NextResponse.json(
            { error: 'Error al enviar el correo', details: error.message },
            { status: 500 }
        );
    }
}