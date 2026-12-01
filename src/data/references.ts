import type { Reference } from '../core/types';

/**
 * Scientific and dataset references. Every fact, structure note and asset in the registries points
 * here by id; the registry validator fails if an id is missing. Add new sources here first.
 */
export const REFERENCES: Reference[] = [
  {
    id: 'bodyparts3d',
    citation:
      'Mitsuhashi, N., Fujieda, K., Tamura, T., Kawamoto, S., Takagi, T., & Okubo, K. (2009). BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Research, 37(Database issue), D782–D785.',
    url: 'https://doi.org/10.1093/nar/gkn613',
  },
  {
    id: 'openstax-ap2e',
    citation: 'Betts, J. G., et al. (2022). Anatomy and Physiology 2e. OpenStax, Rice University. CC BY 4.0.',
    url: 'https://openstax.org/details/books/anatomy-and-physiology-2e',
  },
  {
    id: 'openstax-bio2e',
    citation: 'Clark, M. A., Douglas, M., & Choi, J. (2018). Biology 2e. OpenStax, Rice University. CC BY 4.0.',
    url: 'https://openstax.org/details/books/biology-2e',
  },
  {
    id: 'maganaris-1998',
    citation:
      'Maganaris, C. N., Baltzopoulos, V., & Sargeant, A. J. (1998). Changes in Achilles tendon moment arm from rest to maximum isometric plantarflexion: in vivo observations in man. The Journal of Physiology, 510(3), 977–985.',
    url: 'https://doi.org/10.1111/j.1469-7793.1998.977bj.x',
  },
  {
    id: 'alberts-2015',
    citation: 'Alberts, B., et al. (2015). Molecular Biology of the Cell (6th ed.). Garland Science.',
  },
  {
    id: 'watson-crick-1953',
    citation: 'Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids: a structure for deoxyribose nucleic acid. Nature, 171, 737–738.',
    url: 'https://doi.org/10.1038/171737a0',
  },
  {
    id: 'wang-1979',
    citation: 'Wang, J. C. (1979). Helical repeat of DNA in solution. Proceedings of the National Academy of Sciences, 76(1), 200–203.',
    url: 'https://doi.org/10.1073/pnas.76.1.200',
  },
  {
    id: 'dinosauria-2004',
    citation: 'Weishampel, D. B., Dodson, P., & Osmólska, H. (Eds.) (2004). The Dinosauria (2nd ed.). University of California Press.',
  },
  {
    id: 'paul-2016',
    citation: 'Paul, G. S. (2016). The Princeton Field Guide to Dinosaurs (2nd ed.). Princeton University Press.',
  },
  {
    id: 'ics-chart',
    citation: 'International Commission on Stratigraphy. International Chronostratigraphic Chart (current version).',
    url: 'https://stratigraphy.org/chart',
  },
  {
    id: 'brochu-2003',
    citation:
      'Brochu, C. A. (2003). Osteology of Tyrannosaurus rex: insights from a nearly complete skeleton and high-resolution computed tomographic analysis of the skull. Society of Vertebrate Paleontology Memoir 7.',
    url: 'https://doi.org/10.1080/02724634.2003.10010947',
  },
  {
    id: 'hutchinson-2011',
    citation:
      'Hutchinson, J. R., Bates, K. T., Molnar, J., Allen, V., & Makovicky, P. J. (2011). A computational analysis of limb and body dimensions in Tyrannosaurus rex with implications for locomotion, ontogeny, and growth. PLoS ONE, 6(10), e26037.',
    url: 'https://doi.org/10.1371/journal.pone.0026037',
  },
  {
    id: 'turner-2007',
    citation: 'Turner, A. H., Makovicky, P. J., & Norell, M. A. (2007). Feather quill knobs in the dinosaur Velociraptor. Science, 317(5845), 1721.',
    url: 'https://doi.org/10.1126/science.1145076',
  },
  {
    id: 'ibrahim-2014',
    citation: 'Ibrahim, N., et al. (2014). Semiaquatic adaptations in a giant predatory dinosaur. Science, 345(6204), 1613–1616.',
    url: 'https://doi.org/10.1126/science.1258750',
  },
  {
    id: 'coria-salgado-1995',
    citation: 'Coria, R. A., & Salgado, L. (1995). A new giant carnivorous dinosaur from the Cretaceous of Patagonia. Nature, 377, 224–226.',
    url: 'https://doi.org/10.1038/377224a0',
  },
  {
    id: 'lariviere-1996',
    citation: 'Larivière, S., & Pasitschniak-Arts, M. (1996). Vulpes vulpes. Mammalian Species, 537, 1–11.',
    url: 'https://doi.org/10.2307/3504236',
  },
  {
    id: 'konig-liebich',
    citation: 'König, H. E., & Liebich, H.-G. (Eds.) (2020). Veterinary Anatomy of Domestic Animals: Textbook and Colour Atlas (7th ed.). Thieme.',
  },
  {
    id: 'fishbase-lates',
    citation: 'Froese, R., & Pauly, D. (Eds.). FishBase: Lates calcarifer (Bloch, 1790), Barramundi.',
    url: 'https://www.fishbase.se/summary/Lates-calcarifer.html',
  },
  {
    id: 'helfman-2009',
    citation: 'Helfman, G. S., Collette, B. B., Facey, D. E., & Bowen, B. W. (2009). The Diversity of Fishes (2nd ed.). Wiley-Blackwell.',
  },
  {
    id: 'gullan-cranston-2014',
    citation: 'Gullan, P. J., & Cranston, P. S. (2014). The Insects: An Outline of Entomology (5th ed.). Wiley-Blackwell.',
  },
  {
    id: 'mosquito-taxonomic-inventory',
    citation: 'Harbach, R. E. Mosquito Taxonomic Inventory.',
    url: 'https://mosquito-taxonomic-inventory.myspecies.info/',
  },
];

export const REFERENCE_BY_ID: Record<string, Reference> = Object.fromEntries(REFERENCES.map((r) => [r.id, r]));
