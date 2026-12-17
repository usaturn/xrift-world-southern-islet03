// Shared by the sky, swash and reflective surfaces. All colours here are linear.
export const sky = /* glsl */ `
  uniform sampler2D clouds;
  uniform float time;
  uniform vec3 sun;

  vec3 skyColor(vec3 viewDir) {
    vec3 d = normalize(viewDir);
    float elevation = max(0., d.y);
    // Wind carries lower cloud banks faster than the high sky.
    float flow = .033 * sin(time * .025) * (1. - smoothstep(.45, .8, elevation));
    float u = .255 - atan(d.x, -d.z) / 6.2831853 + flow;
    float v = .5 + asin(elevation) / 3.1415927;
    vec3 photo = texture2D(clouds, vec2(u, v)).rgb;
    float cloud = smoothstep(.081, .49, photo.r * 1.32 - photo.b * .21);
    vec3 blue = mix(vec3(.23,.56,.95), vec3(.003,.102,.41), pow(elevation,.43));
    vec3 color = mix(blue * (.86 + .48 * photo.b), photo * 1.28 + .08, cloud);
    color = mix(vec3(.71,.84,.92),color,smoothstep(0.,.078,elevation));
    return color + vec3(1.,.91,.72) * pow(max(0., dot(d, sun)), 450.) * 1.7;
  }
`
