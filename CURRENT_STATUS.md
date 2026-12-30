# SELLO 1.6.0-beta.5 · fase 1.6 abierta

Producto 684b9cf7d57160cf5f0de4c219d8de232ab51578 en selloSAS. HTML SHA-256 814377f73e8fbe5729f507399621eeabcef13bb1b7ceb73e3e5348e5f703957c. [Validación de la rama](https://github.com/sp110000/selloSAS/actions/runs/52666880544). La beta 4 completó CI. No se actualizó producción.

En Chromium local pasaron test_pades_batch.py, test_pdf.py, test_merge.py, test_verifica.py, test_position.py, test_drafts.py, test_custody.py y test_forensic.py. Los cuatro PDF de los dos lotes completos se validaron con pyHanko y pdfsig con material de ensayo. [Operación y límites](PADES_BATCH.md).

Instalación con Python probada en Linux desde el ZIP y con distribution/test_install.py y el HTML beta 4 como argumento. La reversión exige una versión anterior conservada localmente. Validar las huellas de las nuevas compilaciones antes de actualizar el catálogo del instalador. Sin costes nuevos.
