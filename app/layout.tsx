import type { Metadata } from "next"
import "@fontsource-variable/manrope"
import "./globals.css"
export const metadata: Metadata = {
 title: "NeuralLab — Интерактивная лаборатория ИИ",
 description: "Исследуйте нейронные сети в 3D, обучайте модели в браузере и сравнивайте результаты современных ИИ.",
 icons: {icon:"/favicon.svg"}
}
export default function RootLayout({children}: {children: React.ReactNode}) {
 return <html lang="ru"><body>{children}</body></html>
}
