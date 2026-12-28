import { Injectable } from '@angular/core';
import { ViagemResponseDTO } from '../model/viagem';
import { ItinerarioResponseDto } from '../model/atividade-itinerario';

const COR_PRIMARIA: [number, number, number] = [129, 157, 106]; // #819d6a
const COR_TEXTO: [number, number, number] = [51, 51, 51];
const COR_SUAVE: [number, number, number] = [120, 120, 120];

@Injectable({ providedIn: 'root' })
export class ExportarPdfService {
  async exportarItinerario(
    viagem: ViagemResponseDTO | undefined,
    atividades: ItinerarioResponseDto[]
  ): Promise<void> {
    // Import dinamico para nao pesar o bundle inicial
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const largura = doc.internal.pageSize.getWidth();
    const margem = 14;

    // Cabecalho
    doc.setFillColor(...COR_PRIMARIA);
    doc.rect(0, 0, largura, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(`Itinerário - ${viagem?.destino?.nome ?? 'Viagem'}`, margem, 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const periodo = viagem
      ? `${this.formatarData(viagem.dataIda)} até ${this.formatarData(viagem.dataVolta)}`
      : '';
    doc.text(periodo, margem, 24);

    let y = 42;
    const grupos = this.agruparPorDia(atividades);

    grupos.forEach(([dia, itens]) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }
      doc.setTextColor(...COR_PRIMARIA);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(dia, margem, y);
      y += 3;

      autoTable(doc, {
        startY: y,
        margin: { left: margem, right: margem },
        head: [['Atividade', 'Horário', 'Duração', 'Categoria', 'Orçamento']],
        body: itens.map((a) => [
          {
            content: a.descricao
              ? `${a.nome}\n${this.limparTexto(a.descricao)}`
              : a.nome,
          },
          a.melhorHorario || '-',
          a.duracaoHoras || '-',
          a.categoria || '-',
          this.formatarOrcamento(a.orcamento),
        ]),
        styles: { fontSize: 9, textColor: COR_TEXTO, cellPadding: 2.5, valign: 'top' },
        headStyles: { fillColor: COR_PRIMARIA, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [250, 235, 215] }, // antiquewhite
        columnStyles: {
          0: { cellWidth: 82 },
          1: { cellWidth: 26 },
          2: { cellWidth: 22 },
          3: { cellWidth: 26 },
          4: { cellWidth: 26 },
        },
        didParseCell: (data) => {
          const atividade = itens[data.row.index];
          if (data.section === 'body' && atividade?.itinerarioConcluido) {
            data.cell.styles.textColor = COR_SUAVE;
          }
        },
      });

      y = (doc as any).lastAutoTable.finalY + 10;
    });

    // Rodape com total e paginacao
    const total = atividades.reduce((soma, a) => soma + this.valorNumerico(a.orcamento), 0);
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    doc.setTextColor(...COR_TEXTO);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      `Total de atividades: ${atividades.length}   |   Orçamento estimado: ${this.moeda(total)}`,
      margem,
      y
    );

    const paginas = doc.getNumberOfPages();
    for (let i = 1; i <= paginas; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COR_SUAVE);
      const altura = doc.internal.pageSize.getHeight();
      doc.text('Gerado por VidaPassageira', margem, altura - 8);
      doc.text(`Página ${i} de ${paginas}`, largura - margem, altura - 8, { align: 'right' });
    }

    const nomeArquivo = `itinerario-${this.slug(viagem?.destino?.nome ?? 'viagem')}.pdf`;
    doc.save(nomeArquivo);
  }

  private agruparPorDia(atividades: ItinerarioResponseDto[]): [string, ItinerarioResponseDto[]][] {
    const mapa = new Map<string, ItinerarioResponseDto[]>();
    atividades.forEach((a) => {
      const chave = a.dia ? this.formatarDiaCompleto(a.dia) : 'Sem data definida';
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave)!.push(a);
    });
    return Array.from(mapa.entries());
  }

  private parseData(valor: Date | string): Date {
    if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return new Date(valor + 'T00:00:00');
    }
    return new Date(valor);
  }

  private formatarData(valor: Date | string | undefined): string {
    if (!valor) return '';
    return this.parseData(valor).toLocaleDateString('pt-BR');
  }

  private formatarDiaCompleto(valor: Date | string): string {
    const data = this.parseData(valor);
    const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' });
    return `${data.toLocaleDateString('pt-BR')} - ${semana.charAt(0).toUpperCase()}${semana.slice(1)}`;
  }

  private valorNumerico(orcamento: string | number | null | undefined): number {
    if (orcamento === null || orcamento === undefined || orcamento === '') return 0;
    if (typeof orcamento === 'number') return orcamento;
    const n = parseFloat(orcamento.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }

  private formatarOrcamento(orcamento: string | number | null | undefined): string {
    const valor = this.valorNumerico(orcamento);
    return valor === 0 ? 'Gratuito' : this.moeda(valor);
  }

  private moeda(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  private limparTexto(texto: string): string {
    const div = document.createElement('div');
    div.innerHTML = texto;
    return (div.textContent || '').replace(/\s+/g, ' ').trim();
  }

  private slug(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
}
