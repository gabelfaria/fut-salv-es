import { toPng } from 'html-to-image'

/**
 * Exporta um elemento DOM como imagem PNG com fundo sólido do tema atual.
 */
export async function exportElementAsPng(element, filename = 'fut-salv-es.png', isDark = true) {
  if (!element) return false
  try {
    const dataUrl = await toPng(element, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: isDark ? '#0b111c' : '#f8fafc',
      filter: (node) => {
        if (node?.dataset?.exportIgnore === 'true') return false
        return true
      },
    })
    const link = document.createElement('a')
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return true
  } catch (err) {
    console.error('Erro ao exportar PNG:', err)
    return false
  }
}
