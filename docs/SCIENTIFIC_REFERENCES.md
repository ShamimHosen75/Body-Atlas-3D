# Scientific references

The bibliography lives in `src/data/references.ts`; specimens, facts and structures cite it by
id, and the app shows numbered sources in each specimen panel. Tests fail if a fact cites an id
that does not exist.

## How certainty is labelled

| Label | Meaning | Examples |
| --- | --- | --- |
| **Established** | Directly supported by specimens or well-established literature | Fox is digitigrade; insects have six legs |
| **Estimate** | A published value that varies between studies and methods | Dinosaur body length and mass |
| **Reconstruction** | Scientific or artistic inference, not directly observed | Dinosaur soft tissue, skin and colour; the amber display around the mosquito; schematic cells |

Dinosaur fact sheets keep fossil-supported facts (time range, locality, skeletal features) apart
from reconstructions. Body sizes and masses are labelled as estimates and cite their source.

## What the facts don't cover

- Facts were written from the cited works and standard textbooks without access to paywalled
  full texts from the build environment. Each one is short and conservative. Anything less
  certain is labelled as an estimate or a reconstruction.
- Plain-language descriptions of human structures come from the original app: regex-matched
  notes for well-known organs, otherwise the system summary. They are labelled in the UI.
- Specimens marked `coming-soon` have no facts yet, only taxonomy.

## Bibliography

| Id | Citation | Cited by |
| --- | --- | --- |
| `bodyparts3d` | Mitsuhashi, N., Fujieda, K., Tamura, T., Kawamoto, S., Takagi, T., & Okubo, K. (2009). BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Research, 37(Database issue), D782–D785. [Link](https://doi.org/10.1093/nar/gkn613) | Adult Human — Male, Human Skeleton, Human Skull, Human Brain, Human Heart, Human Lungs, +4 more |
| `openstax-ap2e` | Betts, J. G., et al. (2022). Anatomy and Physiology 2e. OpenStax, Rice University. CC BY 4.0. [Link](https://openstax.org/details/books/anatomy-and-physiology-2e) | Adult Human — Male, Human Skeleton, Human Skull, Human Brain, Human Heart, Human Lungs, +4 more |
| `openstax-bio2e` | Clark, M. A., Douglas, M., & Choi, J. (2018). Biology 2e. OpenStax, Rice University. CC BY 4.0. [Link](https://openstax.org/details/books/biology-2e) | Animal Cell, Plant Cell, DNA Double Helix |
| `alberts-2015` | Alberts, B., et al. (2015). Molecular Biology of the Cell (6th ed.). Garland Science. | Animal Cell, Plant Cell |
| `watson-crick-1953` | Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids: a structure for deoxyribose nucleic acid. Nature, 171, 737–738. [Link](https://doi.org/10.1038/171737a0) | DNA Double Helix |
| `wang-1979` | Wang, J. C. (1979). Helical repeat of DNA in solution. Proceedings of the National Academy of Sciences, 76(1), 200–203. [Link](https://doi.org/10.1073/pnas.76.1.200) | DNA Double Helix |
| `dinosauria-2004` | Weishampel, D. B., Dodson, P., & Osmólska, H. (Eds.) (2004). The Dinosauria (2nd ed.). University of California Press. | Tyrannosaurus rex, Triceratops, Velociraptor, Stegosaurus, Brachiosaurus, Spinosaurus, +5 more |
| `paul-2016` | Paul, G. S. (2016). The Princeton Field Guide to Dinosaurs (2nd ed.). Princeton University Press. | Triceratops, Velociraptor, Stegosaurus |
| `ics-chart` | International Commission on Stratigraphy. International Chronostratigraphic Chart (current version). [Link](https://stratigraphy.org/chart) | Tyrannosaurus rex, Triceratops |
| `brochu-2003` | Brochu, C. A. (2003). Osteology of Tyrannosaurus rex: insights from a nearly complete skeleton and high-resolution computed tomographic analysis of the skull. Society of Vertebrate Paleontology Memoir 7. [Link](https://doi.org/10.1080/02724634.2003.10010947) | Tyrannosaurus rex |
| `hutchinson-2011` | Hutchinson, J. R., Bates, K. T., Molnar, J., Allen, V., & Makovicky, P. J. (2011). A computational analysis of limb and body dimensions in Tyrannosaurus rex with implications for locomotion, ontogeny, and growth. PLoS ONE, 6(10), e26037. [Link](https://doi.org/10.1371/journal.pone.0026037) | Tyrannosaurus rex |
| `turner-2007` | Turner, A. H., Makovicky, P. J., & Norell, M. A. (2007). Feather quill knobs in the dinosaur Velociraptor. Science, 317(5845), 1721. [Link](https://doi.org/10.1126/science.1145076) | Velociraptor |
| `ibrahim-2014` | Ibrahim, N., et al. (2014). Semiaquatic adaptations in a giant predatory dinosaur. Science, 345(6204), 1613–1616. [Link](https://doi.org/10.1126/science.1258750) | Spinosaurus |
| `coria-salgado-1995` | Coria, R. A., & Salgado, L. (1995). A new giant carnivorous dinosaur from the Cretaceous of Patagonia. Nature, 377, 224–226. [Link](https://doi.org/10.1038/377224a0) | Giganotosaurus |
| `lariviere-1996` | Larivière, S., & Pasitschniak-Arts, M. (1996). Vulpes vulpes. Mammalian Species, 537, 1–11. [Link](https://doi.org/10.2307/3504236) | Red Fox |
| `konig-liebich` | König, H. E., & Liebich, H.-G. (Eds.) (2020). Veterinary Anatomy of Domestic Animals: Textbook and Colour Atlas (7th ed.). Thieme. | Red Fox |
| `fishbase-lates` | Froese, R., & Pauly, D. (Eds.). FishBase: Lates calcarifer (Bloch, 1790), Barramundi. [Link](https://www.fishbase.se/summary/Lates-calcarifer.html) | Barramundi |
| `helfman-2009` | Helfman, G. S., Collette, B. B., Facey, D. E., & Bowen, B. W. (2009). The Diversity of Fishes (2nd ed.). Wiley-Blackwell. | Barramundi |
| `gullan-cranston-2014` | Gullan, P. J., & Cranston, P. S. (2014). The Insects: An Outline of Entomology (5th ed.). Wiley-Blackwell. | Mosquito (3D scan, amber display) |
| `mosquito-taxonomic-inventory` | Harbach, R. E. Mosquito Taxonomic Inventory. [Link](https://mosquito-taxonomic-inventory.myspecies.info/) | Mosquito (3D scan, amber display) |
