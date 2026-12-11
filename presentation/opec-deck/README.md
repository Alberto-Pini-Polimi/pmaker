# OPEC Applied Statistics presentation deck

Open `presentation/pmaker.html` in Chrome/Edge/Brave, choose **Open folder** and select this
`opec-deck/` folder, then use **Present**/**Export**.

## Serving locally (optional)

The folder picker (File System Access API) only works in a secure context. `http://localhost`
qualifies, a LAN IP or `0.0.0.0` does not, so from those addresses pmaker cannot open a folder.
To serve the deck on this machine:

```
cd <repository root>
python3 -m http.server 8000 --bind 127.0.0.1
# then open http://localhost:8000/presentation/pmaker.html
```

Use `localhost`/`127.0.0.1` in the address bar, not the machine's IP. Serving is only needed for
the inline YouTube player (slide 36); opened from disk, the slide cover opens the video on
youtube.com, which sidesteps YouTube error 153.

`STYLE_GUIDE.md` is the binding design/content contract for every slide in this folder: copy its
head skeleton and canvas budget when adding a slide. `../paper-text.txt` is a plain-text extract of
the published PDF used to check every number on the slides.
