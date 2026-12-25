#!/bin/sh
set -eu
em++ cpp/web.cpp -std=c++20 -O3 -sALLOW_MEMORY_GROWTH -sSTACK_SIZE=8388608 -sSINGLE_FILE -sMODULARIZE -sEXPORT_NAME=Engine -sENVIRONMENT=worker -sEXPORTED_FUNCTIONS=_run,_sample -sEXPORTED_RUNTIME_METHODS=ccall -o website/engine.js
