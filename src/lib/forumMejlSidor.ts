/** Texterna på sidan där mejlen om svar i forumet stängs av (src/app/api/forum/mejl/route.ts). */
type Sida = { title: string; heading: string; body: string; lugnLank?: boolean }

// Tomt action: formuläret skickas till samma adress, med koden kvar.
const knapp = (val: string, text: string, klass: 'lugn' | 'ljus') =>
  `<form method="post"><input type="hidden" name="val" value="${val}"><button type="submit" class="${klass}">${text}</button></form>`

export function valsida(): Sida {
  return {
    title: 'Mejl om svar', lugnLank: true,
    heading: 'Vilka mejl vill du slippa?',
    body: `<p>Du får fortfarande notisen när du är inne på Svalla.</p>
    ${knapp('diskussion', 'Bara den här diskussionen', 'lugn')}
    ${knapp('alla', 'Alla svar i forumet', 'ljus')}`,
  }
}

export function avstangt(bara: boolean, pa: boolean): Sida {
  if (pa) {
    return {
      title: 'Mejlen är på', heading: 'Mejlen är på igen',
      body: `<p>${bara ? 'Du får mejl när någon svarar i den här diskussionen.' : 'Du får mejl när någon svarar i en diskussion du startat eller följer.'}</p>`,
    }
  }
  return {
    title: 'Avstängt', lugnLank: true, heading: 'Klart, du slipper mejlen',
    body: `<p>${bara ? 'Vi mejlar inte mer om den här diskussionen.' : 'Vi mejlar inte mer om svar i forumet. Du kan slå på det igen under Inställningar.'}</p>
    ${knapp(bara ? 'pa-diskussion' : 'pa-alla', 'Ångra', 'ljus')}`,
  }
}

export function felLank(): Sida {
  return {
    title: 'Ogiltig länk', heading: 'Länken fungerar inte',
    body: '<p>Länken är ofullständig eller ändrad. Stäng av mejlen under Inställningar på Svalla, eller skriv till info@svalla.se så hjälper vi dig.</p>',
  }
}
