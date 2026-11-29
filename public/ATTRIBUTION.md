# Attribution

## Anatomy data

BodyParts3D, © The Database Center for Life Science, licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

- License: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Dataset: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Publication: Mitsuhashi et al. (2009), *BodyParts3D: 3D structure database for anatomical concepts.* https://doi.org/10.1093/nar/gkn613

BodyParts3D represents an adult male reference anatomy. It is not a complete model of
every human structure or variation. This site is educational, not a clinical tool.

## Packaged geometry

The browser-ready files in `public/models/` (`atlas.json` and `body-*.bin.gz`) were
prepared by the open-source project [Human Atlas](https://github.com/ashemag/human-atlas)
(MIT License, Copyright (c) 2026 ashemag) from BodyParts3D 4.0. Their adaptations: axes and
units converted to metres / Y-up, geometry simplified with meshoptimizer (0.2% relative
error per structure, every one of the 2,234 source meshes kept), normals quantised to
16-bit, packed into binary chunks, and display-system groupings assigned. The only change
made here is that chunk URLs in `atlas.json` are relative so the site works from any base path.

```
MIT License

Copyright (c) 2026 ashemag

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Application code

The application code in this repository (`src/`) is an original implementation.
