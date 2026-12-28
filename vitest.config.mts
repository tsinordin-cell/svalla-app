// Låter tester importera moduler som använder @/-aliaset, som Next gör.
// Lades till 2026-10-02 för ruttestet i src/lib/avregistrering.rutt.test.ts.
// Ändrar inget annat: standardinställningarna gäller som förut.
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

//
// 2026-12-28: tidsgränsen per test är 30 s, förut vitests standard 5 s.
// Produktionsbygget efter #1136 föll på ett test som tog 3 s för sig självt
// och över 5 s i bygget, där hela sviten körs samtidigt. MÄTT samma dag: fem
// tester till tog 1,2 till 2 s utan egen gräns och kunde falla på samma sätt.
// Ett test som verkligen har hängt sig stoppas fortfarande, bara senare. De
// tunga testerna har kvar sina egna, längre gränser.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { testTimeout: 30_000 },
})
