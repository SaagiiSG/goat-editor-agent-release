"""HDR (HLG/PQ) -> SDR filter chain shared by make_master.py and prep_broll.py."""
import functools
import subprocess

_TONEMAP = ("zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,"
            "tonemap=mobius:param=0.3:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p")
# no zscale: colour matrix only, so the picture can look flat on HLG footage (Homebrew ffmpeg ships without zscale)
_PLAIN = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"


def has_zscale():
    out = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
    return " zscale " in out


@functools.cache  # one warning per run
def tonemap_chain():
    if has_zscale():
        return _TONEMAP
    print("warning: this ffmpeg has no zscale; HDR footage is converted without tone-mapping and may look washed out. "
          "Install an ffmpeg build with libzimg (for example the gyan.dev full build or Homebrew's ffmpeg-full) for the proper look.", flush=True)
    return _PLAIN
