-- Tar bort tabellen för dagens båt i Ombord. Koden visar då att jämförelsen inte går att göra just nu.
-- Där finns bara poäng med lottade namn, som ändå rensas efter åtta dagar.
drop table if exists public.ombord_dagens;
