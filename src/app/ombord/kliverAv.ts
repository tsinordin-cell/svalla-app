export type Rad = [ikon: 'utensils' | 'toilet' | 'swim' | 'walk', sida: string, sv: [string, string], en: [string, string], de: [string, string]]

/**
 * Det man undrar när man kliver av: mat, toalett och något att göra. Uppgifterna kommer ur ösidorna på svalla.se,
 * där källorna står (island-data.ts). Inga priser och inga klockslag, de byts.
 */
export const LANDAT: Record<string, Rad[]> = {
  // KÄLLA: svenskagasthamnar.se, Waxholm: "Gästhamnen är placerad mitt i centrum", "I Gästhamnen finner du restaurang, bar, café och glasskiosk", "service hus med duschar och toaletter".
  vaxholm: [
    ['utensils', '/restauranger', ['Mat och kaffe', 'Restaurang, café och glasskiosk vid gästhamnen, mitt i centrum.'], ['Food and coffee', 'Restaurant, café and ice cream by the guest harbour, in the middle of town.'], ['Essen und Kaffee', 'Restaurant, Café und Eis am Gästehafen, mitten im Ort.']],
    ['toilet', '', ['Toalett', 'Servicehuset i gästhamnen har toaletter.'], ['Toilet', 'The service building in the guest harbour has toilets.'], ['Toilette', 'Das Servicehaus im Gästehafen hat Toiletten.']],
    ['walk', '/aktiviteter', ['Att göra', 'Gå längs Hamngatan bland trähusen, eller se museet i kastellet.'], ['Things to do', 'Walk along Hamngatan among the wooden houses, or see the museum in the fortress.'], ['Was tun', 'Geh die Hamngatan entlang, zwischen den Holzhäusern, oder besuch das Museum in der Festung.']],
  ],
  // KÄLLA: sandhamn.com, sandhamns-vardshus.se; ksss.se: "servicehusen med dusch, toalett och tvättstuga är endast öppna maj till september"; varmdo.se: Trouville "omkring 20 minuters promenad från hamnen", Fläskberget "Ett fint klippbad alldeles vid Sandhamns by".
  sandhamn: [
    ['utensils', '/restauranger', ['Mat och kaffe', 'Seglarhotellet vid hamnen och Sandhamns Värdshus i byn. Kolla att de har öppet.'], ['Food and coffee', 'Seglarhotellet by the harbour and Sandhamns Värdshus in the village. Check that they are open.'], ['Essen und Kaffee', 'Seglarhotellet am Hafen und Sandhamns Värdshus im Ort. Schau nach, ob sie offen haben.']],
    ['toilet', '', ['Toalett', 'Servicehusen i hamnen har toaletter, från maj till september.'], ['Toilet', 'The service buildings in the harbour have toilets, from May to September.'], ['Toilette', 'Die Servicehäuser im Hafen haben Toiletten, von Mai bis September.']],
    ['swim', '/bad', ['Bada', 'Klippbadet Fläskberget ligger vid byn. Till sandstranden Trouville går du på tjugo minuter.'], ['Swimming', 'The rocks at Fläskberget are next to the village. The sandy beach Trouville is a twenty minute walk.'], ['Baden', 'Die Felsen von Fläskberget liegen beim Ort. Zum Sandstrand Trouville gehst du zwanzig Minuten.']],
  ],
  // KÄLLA: svenskagasthamnar.se, Vrångö: "I gästhamnen finns toaletter", "Hamnen håller öppet mellan 17 april och 15 oktober"; "Det finns mataffär och matställen i hamnen"; kajkantenvrango.se/hitta-hit: "15 minuters promenad över ön", fiskehamnen "på andra sidan av ön"; lansstyrelsen.se: "Det finns en fin sandstrand söder om färjeläget".
  vrango: [
    ['utensils', '/restauranger', ['Mat och kaffe', 'Affär och restaurang i fiskehamnen på andra sidan ön, en kvart till fots.'], ['Food and coffee', 'Shop and restaurant in the fishing harbour on the other side of the island, a fifteen minute walk.'], ['Essen und Kaffee', 'Laden und Restaurant im Fischerhafen auf der anderen Seite der Insel, fünfzehn Minuten zu Fuß.']],
    ['toilet', '', ['Toalett', 'I gästhamnen, från mitten av april till mitten av oktober.'], ['Toilet', 'In the guest harbour, from mid April to mid October.'], ['Toilette', 'Im Gästehafen, von Mitte April bis Mitte Oktober.']],
    ['swim', '/bad', ['Bada', 'Sandstranden ligger söder om färjeläget.'], ['Swimming', 'The sandy beach is south of the ferry jetty.'], ['Baden', 'Der Sandstrand liegt südlich vom Fähranleger.']],
  ],
}
