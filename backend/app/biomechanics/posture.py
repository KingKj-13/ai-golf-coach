"""
Objective posture and movement observation generator.
Produces factual, non-speculative biomechanical observations from measured metrics.
"""
from typing import Dict, List, Any

def generate_posture_observations(
    phase_metrics: Dict[str, Any],
    orientation: str = "face_on"
) -> List[str]:
    """
    Generates factual, objective observations of posture across swing phases.
    Avoids prescriptive or speculative coaching advice.
    """
    observations = []
    
    addr = phase_metrics.get("address", {}).get("angles", {})
    top = phase_metrics.get("top", {}).get("angles", {})
    impact = phase_metrics.get("impact", {}).get("angles", {})
    finish = phase_metrics.get("finish", {}).get("angles", {})

    # Spine observations
    if "spine_inclination" in addr and "spine_inclination" in top:
        diff_spine = top["spine_inclination"] - addr["spine_inclination"]
        observations.append(
            f"Spine inclination measured {addr['spine_inclination']}° at address and "
            f"{top['spine_inclination']}° at top (delta: {diff_spine:+.1f}°)."
        )

    # Knee flexion observations
    if "left_knee_flexion" in addr and "right_knee_flexion" in addr:
        observations.append(
            f"Address knee flexion: Lead knee {addr.get('left_knee_flexion')}°, "
            f"Trail knee {addr.get('right_knee_flexion')}°."
        )

    if "left_knee_flexion" in impact:
        observations.append(
            f"Impact knee flexion: Lead knee measured {impact.get('left_knee_flexion')}°."
        )

    # Shoulder tilt
    if "shoulder_tilt" in top and "shoulder_tilt" in impact:
        observations.append(
            f"Shoulder tilt: {top['shoulder_tilt']}° at top of backswing, "
            f"{impact['shoulder_tilt']}° at impact position."
        )

    # Lead arm extension
    if "left_elbow_flexion" in top:
        ext = top["left_elbow_flexion"]
        observations.append(f"Lead arm angle at top of backswing measured {ext}°.")

    if not observations:
        observations.append("Basic postural angles recorded across available phase keyframes.")

    return observations

def generate_movement_observations(
    phase_metrics: Dict[str, Any],
    orientation: str = "face_on"
) -> List[str]:
    """
    Generates factual, objective observations of relative head, hip, and sway movements.
    """
    observations = []

    top_m = phase_metrics.get("top", {}).get("movements", {})
    imp_m = phase_metrics.get("impact", {}).get("movements", {})
    fin_m = phase_metrics.get("finish", {}).get("movements", {})

    # Head movement
    if "head_movement" in top_m:
        h_disp = top_m["head_movement"].get("total_disp", 0.0)
        h_dx = top_m["head_movement"].get("dx", 0.0)
        h_dy = top_m["head_movement"].get("dy", 0.0)
        observations.append(
            f"Head displacement at top of swing relative to address: "
            f"lateral {h_dx:+.3f}, vertical {h_dy:+.3f} (total: {h_disp:.3f} frame units)."
        )

    # Pelvic sway & weight shift proxy
    if "lateral_sway" in top_m and "lateral_sway" in imp_m:
        sway_top = top_m["lateral_sway"]
        sway_imp = imp_m["lateral_sway"]
        observations.append(
            f"Pelvic lateral shift from address: {sway_top:+.3f} units at top, "
            f"{sway_imp:+.3f} units at impact."
        )

    if "weight_shift_lead_pct" in imp_m:
        lead_pct = imp_m["weight_shift_lead_pct"]
        observations.append(
            f"Pelvis position relative to base of support at impact: {lead_pct:.1f}% toward lead foot."
        )

    if not observations:
        observations.append("Relative movement vectors recorded across detected phases.")

    return observations
