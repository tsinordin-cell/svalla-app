/** Manuset är skrivet i stycken. I bild visas en mening i taget, så att texten följer rösten. */
export const dela = (stycke: string): string[] => stycke.replace(/([.!?…]["”']?)\s+/g, '$1\n').split('\n')
