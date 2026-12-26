# Anatomy data attribution

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- License: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (updated 2025-02-27)
- Dataset: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- License terms: https://creativecommons.org/licenses/by/4.0/
- Source geometry: `isa_BP3D_4.0_obj_99.zip`, BodyParts3D 4.0.
- English names and relationships: IS-A and PART-OF concept, element, and inclusion tables from the same archive.
- Publication: Mitsuhashi et al. (2009), BodyParts3D: 3D structure database for anatomical concepts. https://doi.org/10.1093/nar/gkn613

Upstream adaptations: axes and units converted from millimeters/Z-up to meters/Y-up; translated to rest at the stage; geometry simplified using meshoptimizer with 0.2% relative error limit per structure; normals quantized to signed 16-bit; packed into binary chunks; curated display system groupings and colors. The source contains 2,234 individual OBJ meshes; all remain represented. The combined hierarchy contains 3,432 named FMA concepts, which may reference multiple meshes. Original source identity is preserved in the manifest.

Source OBJ comments mention an older CC BY-SA 2.1 Japan license. The official current database license linked above supersedes that legacy text and explicitly permits redistribution and adaptation under CC BY 4.0.

BodyParts3D represents an adult male reference anatomy based on TARO MRI and anatomical illustration refinements. It is not a complete model of every possible human anatomical structure or variation. This interface is educational and is not a clinical tool.

## Lung geometry

Female reference anatomy: Kristen Browne and Heidi Schlehlein, Human Reference Atlas / HuBMAP, *3D Reference Organ Set for Female v1.5* (2023). CC BY 4.0. Geometry adapted for this viewer.

- Source DOI: https://doi.org/10.48539/HBM352.BTSQ.586
- Dataset: https://lod.humanatlas.io/ref-organ/united-female/v1.5
- Original GLB: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb
- License: https://creativecommons.org/licenses/by/4.0/

Upstream adaptations: translated native meter/Y-up coordinates onto the stage, coincident vertices welded and source normals averaged, geometry simplified with a 0.2% per-structure relative error bound, and normals quantized. Colors and display systems are curated for this interface. All 888 source meshes are represented, with 1,073 source nodes available as selectable individual or compound concepts.

## AGARTUU adaptations

- [BodyParts3D via human-atlas](https://github.com/ashemag/human-atlas/tree/1c38bf35c254a891200d3cedecfd57abebe83d8d/public/models) provides atlas.json and body chunks for the heart, brain and skeleton.
- [HRA via human-atlas](https://github.com/ashemag/human-atlas/tree/d72b4f6db42e41a8db84b1c19ff6d86ee7b65284/public/models) provides atlas-female.json and female-7.bin for the lungs.
- Run `python tools/atlas26.py path/to/models` with both sets of inputs and numpy. Only selected structures are retained. Coordinates are centred and uniformly normalised per lesson. Normals are decoded. Structures are grouped by teaching region with the source IDs recorded in node extras. The four resulting GLBs are distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Colours, synthetic tissue textures, movement and exploded views are educational approximations. Cavity casts visualise blood spaces. The cardiac cycle does not simulate flow or individual valve cusps. A cut clips the view without synthesising histological surfaces. The models are not for clinical use.

## Circulation, digestive tract and visual pathway

The same BodyParts3D release supplies the digestive tract and the structures along the visual pathway, and the heart, valves, blood spaces, trachea and vessels of the circulation lesson. Lung lobes in the last lesson are translated from the HRA female release above. Registration between the two people is approximate. The three additional GLBs are adapted and redistributed under CC BY 4.0 with the credits above. See tools/atlas26.py for selection and placement.

The red and blue coding represents oxygenation. Moving tracers follow schematic paths, including enlarged capillary beds and one representative systemic return. The animation illustrates order of passage, not measured velocity, vessel calibre or a patient-specific flow simulation. The visual pathway is a selection of structures, not a tractography reconstruction.

## Interactive atlas 27

The ten artwork/atlas27-*.glb files use the two CC BY 4.0 datasets credited above. Download public/models at the two pinned human-atlas revisions above into separate directories. Run `python3 tools/anatomy27.py BODY_MODELS HRA_MODELS` with NumPy to reproduce the catalog, regrouping, transforms, subset selection, colors and GLB repacking. This redistributes selected surfaces, not whole datasets. Bones are individually indexed using the conventional adult count. The six ossicles, thyroid and skin layers are explanatory constructions, clearly marked in the UI. Adjacent surfaces are visual context. They are not a validated joint graph. The HRA placements are approximate. Not every organ has internal segmentation. The educational labels and notes have not undergone independent clinical review.

Further reading for review: [OpenStax Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e), chapters 5–25.

### Studying neighbouring bones

The study view pairs two registered surfaces and colours the selected bone in amber. It uses an undirected graph of 319 selected adult connections across 206 entries, including sutures, the pubic symphysis and the connections of ribs I–VII to the sternum via cartilage. A link does not imply a synovial joint, direct bone contact or a biomechanical simulation. No joint is assigned to the hyoid. The six auditory ossicles are study reconstructions. The catalogue models typical anatomy with a limited selection of contacts. It cannot resolve individual variation or small articular gaps left by mesh reduction.

Review references for the axial skeleton and limbs in OpenStax Anatomy and Physiology 2e, sections [7.2](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-2-the-skull), [7.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column), [7.4](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-4-the-thoracic-cage), [8.2](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb) and [8.4](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb). The automated checks verify graph consistency and selected landmarks, not clinical accuracy.
