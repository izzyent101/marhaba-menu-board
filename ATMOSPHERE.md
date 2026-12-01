# Continuous coastal lighting

The v2.4 renderer retains the owner's original beach composition, surf loop and cloud heading artwork. The hours sit at x=210, with the entire block above the original tree line.

The old picture dissolve is removed. One daytime photograph supplies the foliage silhouette and cloud density at every time of day. Lighting changes on that same geometry. The night illustration supplies only extracted stars, a luminous Milky Way, and a small lunar surface sample; its alternate clouds, tree shapes and baked-in moon never replace the daytime composition.

## Solar clock

Automatic mode calculates SunCalc sun and moon altitude, azimuth and lunar illumination for Minneapolis. It updates every second. The renderer interpolates angular directions over a fraction of a second, rather than interpolating day/night pictures. The camera faces south, so morning light is on the left and evening light is on the right. Disc directions, water reflection paths and direct illumination share these inputs. The illustrated star field is decorative and is not an astronomical star catalogue.

The temporary day preview samples today's actual solar clock from nine hours before local solar noon to ten hours after it. It plays in 90 seconds, can be paused or scrubbed, and never modifies the real clock or saves a simulated time. Normal Automatic mode progresses over the real day; it does not run the accelerated preview loop. Finishing the preview restores the selected lighting mode. Completing playback returns to that mode after an eight-second night hold; scrubbing or pausing cancels that automatic return.

## Atmospheric pass

A 128×64 texture integrates single Rayleigh and Mie scattering through a spherical atmosphere. Distances use kilometres: Earth radius 6360, top of atmosphere 6420, camera elevation 0.005. Exponential scale heights are 8 km for air and 1.2 km for aerosols, with an ozone absorption layer around 25 km. Sixteen quadratically distributed view samples and six light-path samples integrate optical depth; the planet occludes direct sunlight below its horizon.

The expensive pass runs at most ten times per second while solar directions change, and less often in ordinary real-time operation. The main pass composites its light with detailed photographic cloud density, canopy wind, the original moving water and sand. Gamma conversion occurs after compositing in linear light. Direct sunlight reddens through the same atmospheric density profile. Twilight, diffuse ambient illumination, exposure and moonlit visibility include calibrated artistic approximations, rather than a full spectral/multiple-scattering simulation. The surf retains its original 1280×720 source detail and loop.

References for the scattering model and terminology:

- Eric Bruneton, [Precomputed Atmospheric Scattering: a New Implementation](https://ebruneton.github.io/precomputed_atmospheric_scattering/). The implementation here is a smaller single-scattering integration, not Bruneton's full model or precomputed multiple-scattering algorithm.
- Three.js [Sky shader source](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/objects/Sky.js), an established practical atmospheric renderer. No Three.js runtime is bundled.

## Scene materials and wind

The header uses one edge-to-edge sheet of smoked glass with background blur and a single fine bottom edge. Its neutral tint moves continuously from daylight through warm twilight to deep blue night. The date uses Cormorant Garamond, weather uses Manrope with Rajdhani temperature digits, and the clock uses seven-segment vector numerals. Beveled ivory bars, faint inactive segments, a two-dot colon and a gold AM/PM marker match the supplied clock reference. Hours omit a leading zero; seconds follow the saved visibility setting. The brand remains unboxed and stationary. The actual clock, saved colors and weather data remain independent of scene previews.

Cloud lettering keeps the existing photographic volume and alpha channel. A continuous three-point RGB transfer shades recesses, midtones and bright rims separately: neutral daylight, warm sunset, and cool moonlight. This changes the material rather than placing a brightness wash over it.

Five canopy regions share irregular gusts with different spring phases. A quadratic height envelope anchors roots, allows larger crown movement, and adds smaller, faster frond flutter. This is a photographic displacement approximation, not a full 3D tree simulation. Original filmed surf remains the source of every breaking wave. Night exposure adds blue ambient light, restrained star twinkle, cloud rims and silver highlights derived from the moving surf's foam.

## Validation

- Unit checks cover every second of one complete solar day, seasonal daylight, daylight-saving boundaries, direct-beam reddening, gradual label ink, and saved hours/price migration.
- Browser checks exercise dawn, morning, midday, golden hour, sunset, blue hour and night; temporary preview controls and clock isolation; moving surf and its wrap; motion preferences; original video; GPU failure/retry; resize and saved edits.
- Output is capped at 1920 pixels wide and 30 fps. The scene pauses while hidden. Reduced motion pauses wind, clouds and surf while retaining the current solar lighting.

## TV header sizing (2.6)

The recommended header is 144 design pixels high, with seven-segment digits at 80% of that height. At 1920×1080 this gives a 115.2-pixel clock, twice the previous 57.6 pixels. The date is approximately twice its previous size; weather and AM/PM also increase. Compact (96), Large (144), and Extra large (168) presets are available in the editor. The header is capped at 20% of the window height for unusual aspect ratios. Date and weather typography stops growing at 152 design pixels to keep long conditions clear of the centered brand.

A saved legacy 96-pixel default migrates to Large once. A subsequent Compact selection persists. The storage key, prices, edited labels, hours, colors and clock visibility preferences remain intact.

Pricing text is drawn with a separate vertical compensation factor: its screen height and width stay equal to the previous 96-pixel-header layout while row baselines use the available space. This applies to labels, amounts, per-pound suffixes and notices. Browser checks compare all eleven rendered amounts before and after changing header size and check their screen boundaries. The default price values and layout lanes are unchanged.
