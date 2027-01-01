let seq = 0;
function coast(k = 0, wide = false) {
  const id = 'm' + seq++,
    [sky, water, sun, dark] = [
      ['#205460', '#45827b', '#ffdb92', '#092b32'],
      ['#644351', '#c07757', '#ffcf91', '#381f34'],
      ['#283859', '#5b7493', '#f5dda8', '#111f38'],
      ['#5f4023', '#b79159', '#ffe4a0', '#332818'],
    ][k];
  let seed = 79;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lines = Array.from({ length: 280 }, (_, i) => {
    const y = 175 + random() * 102,
      x = 420 + random() * 660;
    return `<path d="M${x} ${y}h${random() * 58}" stroke="${Math.abs(x - 750) < (y - 144) * 0.86 ? sun : i % 2 ? '#fff' : dark}" opacity="${0.13 + random() * 0.47}" stroke-width="${random() * 1.6}"/>`;
  }).join('');
  return `<svg aria-hidden="true" class="art" viewBox="${wide ? '0 0 1100 268' : '676 14 260 247'}" preserveAspectRatio="${wide ? 'none' : 'xMidYMid slice'}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".63" stop-color="${water}"/><stop offset="1" stop-color="${sun}"/></linearGradient><linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
<rect width="1100" height="180" fill="url(#${id})"/>
${Array.from({ length: 96 }, () => `<circle cx="${random() * 750 + 350}" cy="${random() * 105}" r="${random() * 1.15}" fill="#ffebbd" opacity=".6"/>`).join('')}
<circle cx="750" cy="113" r="49" fill="${sun}"/><g fill="none" stroke="${sun}" stroke-width=".7" opacity=".45"><circle cx="750" cy="113" r="56"/><circle cx="750" cy="113" r="61"/></g>
<path d="M0 100L420 90 542 125 603 108 622 113 690 148 726 142 759 152 794 144 819 149 946 93 1003 118 1100 83V180H0Z" fill="${sky}" opacity=".49"/>
<path d="M0 150L420 96 498 118 552 109 574 121 611 128 649 151 672 154 711 173H0ZM807 173L897 142 937 150 1009 119 1041 130 1100 105V173Z" fill="${dark}" opacity=".65"/>
<path d="M0 171H1100V268H0Z" fill="url(#${id}w)"/>${lines}
<path d="M0 120L486 131 528 161 560 169 567 184 625 193 660 209 602 214 555 230 620 238 687 268H0Z" fill="${dark}"/>
${k === 0 || k === 3 ? `<path d="M845 79L495 26V118Z" fill="#ffe6a3" opacity=".19"/><g fill="${dark}"><path d="M827 164L836 89H854L864 164Z"/><path d="M832 91H858V86H832ZM834 72L845 63 857 72Z"/><path d="M837 72H853V87H837Z"/></g><path d="M836 92H843L839 157H828Z" fill="#f4dfb7"/><path d="M839 74H851V84H839Z" fill="#ffdf86"/><path d="M845 64V56M845 73V85M829 88V82H861V88" fill="none" stroke="${dark}" stroke-width="1.4"/><path d="M850 124V132M846 102V109" stroke="${sun}" stroke-width="3"/><path d="M870 156V139L884 130 900 139V156Z" fill="${dark}"/><path d="M874 143H880V149H874Z" fill="${sun}"/>` : k === 1 ? `<path fill="${dark}" d="M756 188H871L854 202H777ZM822 179V68H825V181ZM827 87L863 164H827Z"/><path d="M817 79Q770 128 769 171L817 161Z" fill="#ffe4ae"/>` : `<path d="M846 160L854 115 871 97 883 70 897 95 913 108 929 165Z" fill="${dark}"/><path d="M883 70L897 95 914 109 890 99 881 92 876 99 864 104Z" fill="#f1e1c3"/>`}
<path d="M1100 114L1052 144 1023 132 970 169 930 170 909 157 880 151 854 147 833 152 820 161 816 179 798 184 789 191 858 191 893 207 939 214 976 232 911 248 877 268H1100Z" fill="${dark}" transform="translate(${k === 1 ? 124 : 0} 0)"/>
<g fill="${dark}">${Array.from({ length: 40 }, () => {
    const x = 943 + random() * 170,
      y = 175 - (x - 943) * 0.23,
      h = 25 + random() * 62;
    return `<path d="M${x} ${y - h}l-8 ${h * 0.6}h4l-10 ${h * 0.43}h28l-10 -${h * 0.43}h4Z"/>`;
  }).join('')}</g>
<g stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round"><path d="M655 60q9 -2 16 5q4 -9 15 -12M699 85q6 -1 11 5q3 -8 11 -9M694 38q6 -1 12 4q3 -7 10 -8"/></g></svg>`;
}

const landscapes = new Map();
export function art(i = 0, wide = false) {
  const key = wide ? 'wide' : i % 4;
  if (!landscapes.has(key)) {
    // Las cinco ilustraciones se comparten entre portadas durante toda la sesión.
    const svg = coast(i % 4, wide);
    landscapes.set(
      key,
      URL.createObjectURL
        ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
        : 'data:image/svg+xml,' + encodeURIComponent(svg)
    );
  }
  return '<img alt="" class="art" src="' + landscapes.get(key) + '">';
}
