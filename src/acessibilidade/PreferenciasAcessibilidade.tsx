import type { ReactNode } from 'react';
import { create } from 'zustand';
import { formatarNumero, useT } from '../i18n';
import './apresentacao.css';

const CHAVE = 'rabisco.apresentacao';
const TAMANHOS = [100, 115, 130] as const;
type Tamanho = (typeof TAMANHOS)[number];

interface Preferencias {
  contraste: boolean;
  tamanho: Tamanho;
}

function lerPreferencias(): Preferencias {
  const padrao: Preferencias = { contraste: false, tamanho: 100 };
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (!salvo || typeof salvo !== 'object') return padrao;
    const { contraste, tamanho } = salvo as Partial<Preferencias>;
    return {
      contraste: contraste === true,
      tamanho: tamanho === 115 || tamanho === 130 ? tamanho : 100,
    };
  } catch {
    return padrao;
  }
}

function aplicarPreferencias({ contraste, tamanho }: Preferencias) {
  if (typeof document === 'undefined') return;
  const raiz = document.documentElement;
  raiz.toggleAttribute('data-contraste-ui', contraste);
  if (tamanho === 100) delete raiz.dataset.tamanhoUi;
  else raiz.dataset.tamanhoUi = String(tamanho);
}

const usePreferencias = create<Preferencias & { mudar(valores: Partial<Preferencias>): void }>(
  (set, get) => {
    const iniciais = lerPreferencias();
    aplicarPreferencias(iniciais);
    return {
      ...iniciais,
      mudar(valores) {
        const atuais = get();
        const preferidas = {
          contraste: valores.contraste ?? atuais.contraste,
          tamanho: valores.tamanho ?? atuais.tamanho,
        };
        aplicarPreferencias(preferidas);
        set(preferidas);
        try {
          localStorage.setItem(CHAVE, JSON.stringify(preferidas));
        } catch {
          // O ajuste ainda vale na aba quando o navegador bloqueia o armazenamento.
        }
      },
    };
  },
);

export function PreferenciasAcessibilidade({ children }: { children?: ReactNode }) {
  const t = useT();
  const { contraste, tamanho, mudar } = usePreferencias();
  return (
    <div className="preferencias-acessibilidade">
      <label>
        <input
          type="checkbox"
          checked={contraste}
          onChange={(evento) => mudar({ contraste: evento.currentTarget.checked })}
        />
        {t('Alto contraste')}
      </label>
      <label>
        {t('Tamanho da interface')}
        <select
          value={tamanho}
          onChange={(evento) => {
            const valor = Number(evento.currentTarget.value);
            const escolhido = TAMANHOS.find((opcao) => opcao === valor);
            if (escolhido) mudar({ tamanho: escolhido });
          }}
        >
          {TAMANHOS.map((opcao) => (
            <option key={opcao} value={opcao}>
              {formatarNumero(opcao / 100, { style: 'percent' })}
            </option>
          ))}
        </select>
      </label>
      {children}
    </div>
  );
}
