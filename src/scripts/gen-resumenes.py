# Genera src/lib/resumenes.ts a partir de src/content/resumenes/capNN-{es,en}.txt
# Uso: python3 -I src/scripts/gen-resumenes.py
import glob, json, os, re

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

# Capítulos cuyo resumen ya ha aprobado el autor. El resto sale como «Pendiente de revisión».
REVIEWED = {1, 2, 3, 4, 5, 6, 7, 8, 9}

data = {}
for path in sorted(glob.glob(os.path.join(root, 'content', 'resumenes', 'cap*-es.txt'))):
    n = int(re.search(r'cap(\d+)-es', path).group(1))
    entry = {'reviewed': n in REVIEWED}
    for loc in ('es', 'en'):
        with open(path.replace('-es.txt', f'-{loc}.txt'), encoding='utf-8') as f:
            entry[loc] = [line.strip() for line in f if line.strip()]
    data[n] = entry

with open(os.path.join(root, 'lib', 'resumenes.ts'), 'w', encoding='utf-8') as f:
    f.write('// Generado por src/scripts/gen-resumenes.py: no editar a mano.\n')
    f.write('// La clave es el número del capítulo (campo «order»). *Así* se marca la cursiva.\n')
    f.write('export type Summary = { reviewed: boolean; es: string[]; en: string[] }\n\n')
    f.write('export const SUMMARIES: Record<number, Summary> = ')
    f.write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(len(data), 'resúmenes')
