import { sky } from './sky'

// At the waterline, travel time is tied to bottom elevation. This bends
// approaching crests around the headlands. In deep water the swell is planar.
export const waves = /* glsl */ `
  float swash(vec3 bed, float t) {
    vec2 p = bed.xz;
    float lag = bed.y * 4.2 + dot(p, vec2(.07, .14)) + .18 * sin(.82 * p.x - p.y * .4);
    float surge = sin(t * 1.18 - lag);
    float sets = sin(t * .42 + p.x * .36);
    float backwash = sin(t * 1.84 - lag * 1.43 + p.x * .57);
    return (.135 + .033 * sets) * surge + .041 * backwash + .032 * sets
      + .012 * sin(3.23*t - lag * 2.6 + p.y * 1.41);
  }
`

export const waterVertex = /* glsl */ `
  uniform float time;
  ${waves}
  varying vec3 pos;
  varying vec3 eye;
  varying float depth;
  varying float breaker;

  void main() {
    vec2 p = position.xz;
    float shore = swash(position, time);
    float offshore = smoothstep(.36, 1.7, -position.y);
    float swell = .135 * sin(.67 * p.x + .29 * p.y + time * 1.1)
                + .082 * sin(.71 * p.y - .87 * p.x - time * 1.6)
                + .035 * sin(1.96 * p.x + p.y + time * 2.1);
    float h = mix(shore, swell, offshore) * (1. - smoothstep(20.,47.,length(p)));
    pos = vec3(p.x, h, p.y);
    depth = h - position.y;
    breaker = smoothstep(.078,.175,shore) * (1. - offshore);
    vec4 world = modelMatrix * vec4(pos, 1.);
    eye = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

export const waterFragment = /* glsl */ `
  ${sky}
  uniform sampler2D ripple;
  varying vec3 pos;
  varying vec3 eye;
  varying float depth;
  varying float breaker;

  void main(){
    if (depth < 0.) discard;
    vec2 p = pos.xz;
    float distanceToEye = length(eye);
    vec3 V = normalize(eye);
    vec2 wind = vec2(.031, -.019) * time;
    vec4 a = texture2D(ripple, p * .073 + wind);
    vec4 b = texture2D(ripple, p.yx * .163 - wind * 1.21);
    vec4 c = texture2D(ripple, p * .45 + wind * 2.7);
    vec2 gradient = (a.rg - .5) * .45 + (b.gr - .5) * .27 + (c.rg - .5) * .17;
    vec3 N = normalize(cross(dFdx(pos), dFdy(pos)));
    N = mix(N,vec3(0.,1.,0.),smoothstep(18.,32.,length(p)));
    N = normalize(N + vec3(gradient.x,0.,gradient.y));
    vec3 reflected = reflect(-V,N);
    reflected.y = abs(reflected.y);
    float grazing = pow(1. - clamp(dot(V,N),0.,1.), 4.);
    float fresnel = .025 + grazing * .64;
    float glints = pow(max(0., dot(reflected,sun)), 570.);

    // Colour attenuation over a sandy bottom and mottled reef patches.
    float shoal = texture2D(ripple, p * .023).b;
    float path = depth * (1.25 - shoal * .56);
    vec3 water = mix(vec3(.20,.81,.71), vec3(.008,.5,.48), smoothstep(.0,.8,path));
    water = mix(water, vec3(.002,.21,.32), smoothstep(.6,2.6,path));
    water = mix(water, vec3(.005,.067,.16), smoothstep(2.,6.,path));
    float caustic = pow(1. - abs(a.a + b.a - 1.), 13.);
    water *= .83 + .27 * shoal + .29 * caustic * exp(-depth);
    vec3 color = mix(water, skyColor(reflected), fresnel);
    color += glints * vec3(3.6,3.,2.2);
    color = mix(color,vec3(.034,.19,.367),smoothstep(38.,110.,distanceToEye)*.78);
    color = mix(color,vec3(.42,.66,.79),smoothstep(100.,420.,distanceToEye)*.59);

    // Break the thin leading edge into cells with smaller trails of froth.
    vec2 foamUV = p * .32 + .12 * vec2(a.b,b.b) + wind * .58;
    vec4 froth = texture2D(ripple,foamUV);
    float holes = .58 * froth.b + .27 * c.b + .15 * b.b;
    float lace = 1. - smoothstep(.01,.12,abs(froth.a - .52));
    float line = 1. - smoothstep(.001,.085,depth + (holes - .5) * .096);
    float crest = breaker * smoothstep(.0,.15,depth) * (.25 + a.b);
    float foam = smoothstep(.51,.76, holes * .76 + line * .32 + crest * .33 + .14 * lace);
    foam = max(foam,line * (.22 + .23 * lace));
    foam *= 1. - smoothstep(.45,1.48,depth);
    color = mix(color,vec3(.77,.93,.96) + c.b * .18,foam);
    float opacity = mix(.15,.99,smoothstep(.0,.49,depth)) + fresnel * .64;
    gl_FragColor = vec4(color,min(1., opacity + foam));
    #include <colorspace_fragment>
  }
`
