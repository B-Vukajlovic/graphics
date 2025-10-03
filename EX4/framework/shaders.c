/* Computer Graphics and Game Technology, Assignment Ray-tracing
 *
 * Student name ....
 * Student email ...
 * Collegekaart ....
 * Date ............
 * Comments ........
 *
 *
 * (always fill in these fields before submitting!!)
 */

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include "shaders.h"
#include "perlin.h"
#include "v3math.h"
#include "intersection.h"
#include "scene.h"
#include "quat.h"
#include "constants.h"

// shade_constant()
//
// Always return the same color. This shader does no real computations
// based on normal, light position, etc. As such, it merely creates
// a "silhouette" of an object.

vec3
shade_constant(intersection_point ip)
{
    return v3_create(1, 0, 0);
}

vec3
shade_matte(intersection_point ip)
{
    const vec3 cd = v3_create(1.0f, 0.0f, 0.0f);
    vec3 cf = v3_multiply(cd, scene_ambient_light);

    const float eps = 1e-4f;

    ip.n = v3_normalize(ip.n);

    for (int li_idx = 0; li_idx < scene_num_lights; ++li_idx)
    {
        light L = scene_lights[li_idx];

        vec3 Ldir = v3_normalize(v3_subtract(L.position, ip.p));
        float ndotl = v3_dotprod(ip.n, Ldir);

        if (ndotl <= 0.0f) continue;

        vec3 shadow_origin = v3_add(ip.p, v3_multiply(ip.n, eps));
        if (shadow_check(shadow_origin, Ldir)) continue;

        float diff = L.intensity * ndotl;
        cf = v3_add(cf, v3_multiply(cd, diff));
    }

    cf.x = fminf(1.0f, fmaxf(0.0f, cf.x));
    cf.y = fminf(1.0f, fmaxf(0.0f, cf.y));
    cf.z = fminf(1.0f, fmaxf(0.0f, cf.z));
    return cf;
}

vec3
shade_blinn_phong(intersection_point ip)
{
    const float kd = 0.8f, ks = 0.5f, alpha = 50.0f;
    const vec3  cd = v3_create(1.0f, 0.0f, 0.0f);
    const vec3  cs = v3_create(1.0f, 1.0f, 1.0f);

    vec3 cf = v3_multiply(cd, scene_ambient_light);
    const float eps = 1e-4f;

    ip.n = v3_normalize(ip.n);
    vec3 V = v3_normalize(ip.i);

    for (int li_idx = 0; li_idx < scene_num_lights; ++li_idx)
    {
        light L = scene_lights[li_idx];

        vec3 Ldir = v3_normalize(v3_subtract(L.position, ip.p));
        float ndotl = v3_dotprod(ip.n, Ldir);
        if (ndotl <= 0.0f) continue; 

        vec3 shadow_origin = v3_add(ip.p, v3_multiply(ip.n, eps));
        if (shadow_check(shadow_origin, Ldir)) continue;

        float diffuse = kd * L.intensity * ndotl;

        vec3 H = v3_normalize(v3_add(Ldir, V));
        float ndoth = v3_dotprod(ip.n, H);
        float specular = (ndoth > 0.0f) ? ks * L.intensity * powf(ndoth, alpha) : 0.0f;

        cf = v3_add(cf, v3_multiply(cd, diffuse));
        cf = v3_add(cf, v3_multiply(cs, specular));
    }

    cf.x = fminf(1.0f, fmaxf(0.0f, cf.x));
    cf.y = fminf(1.0f, fmaxf(0.0f, cf.y));
    cf.z = fminf(1.0f, fmaxf(0.0f, cf.z));
    return cf;
}

vec3
shade_reflection(intersection_point ip)
{
    vec3 matte = shade_matte(ip);

    float idotn = v3_dotprod(ip.i, v3_normalize(ip.n));
    vec3  r = v3_normalize(v3_subtract(v3_multiply(ip.n, 2.0f * idotn), ip.i));

    const float eps = 1e-4f;
    vec3 origin = v3_add(ip.p, v3_multiply(r, eps));

    vec3 reflected = ray_color(ip.ray_level + 1, origin, r);

    vec3 cf = v3_add(v3_multiply(matte, 0.75f), v3_multiply(reflected, 0.25f));
    cf.x = fminf(1.0f, fmaxf(0.0f, cf.x));
    cf.y = fminf(1.0f, fmaxf(0.0f, cf.y));
    cf.z = fminf(1.0f, fmaxf(0.0f, cf.z));
    return cf;
}



// Returns the shaded color for the given point to shade.
// Calls the relevant shading function based on the material index.
vec3
shade(intersection_point ip)
{
  switch (ip.material)
  {
    case 0:
      return shade_constant(ip);
    case 1:
      return shade_matte(ip);
    case 2:
      return shade_blinn_phong(ip);
    case 3:
      return shade_reflection(ip);
    default:
      return shade_constant(ip);

  }
}

// Determine the surface color for the first object intersected by
// the given ray, or return the scene background color when no
// intersection is found
vec3
ray_color(int level, vec3 ray_origin, vec3 ray_direction)
{
    intersection_point  ip;

    // If this ray has been reflected too many times, simply
    // return the background color.
    if (level >= 3)
        return scene_background_color;

    // Check if the ray intersects anything in the scene
    if (find_first_intersection(&ip, ray_origin, ray_direction))
    {
        // Shade the found intersection point
        ip.ray_level = level;
        return shade(ip);
    }

    // Nothing was hit, return background color
    return scene_background_color;
}
