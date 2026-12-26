/**
 * Address search box for Google Maps.
 *
 * Replaces google.maps.places.SearchBox, which Google does not offer to new
 * Cloud projects. Suggestions come from Places API (New). Keys that only have
 * the legacy Places API keep working, and pressing Enter falls back to the
 * Geocoding API when no suggestion is available.
 *
 * Usage: remAddressSearch(inputElement, function(latLng, label) { ... });
 */
(function(window, document) {
    'use strict';

    if (window.remAddressSearch) {
        return;
    }

    var vars = window.rem_address_search_vars || {};
    var DELAY = 300;
    var MIN_LENGTH = 3;
    var counter = 0;

    function addStyles() {
        if (document.getElementById('rem-address-search-css')) {
            return;
        }
        var style = document.createElement('style');
        style.id = 'rem-address-search-css';
        style.textContent =
            '.rem-address-list{position:absolute;z-index:1000000;margin:0;padding:0;list-style:none;background:#fff;color:#222;border:1px solid #ccc;box-shadow:0 2px 8px rgba(0,0,0,.2);font-size:14px;line-height:1.4;text-align:start;box-sizing:border-box}' +
            '.rem-address-list li{margin:0;padding:8px 12px;list-style:none;overflow-wrap:anywhere}' +
            '.rem-address-list li[role=option]{cursor:pointer}' +
            '.rem-address-list li[aria-selected=true],.rem-address-list li[role=option]:hover{background:#eef2f7}' +
            '.rem-address-list .rem-address-credit{padding:4px 12px;font-size:12px;color:#5e5e5e;text-align:end}';
        document.head.appendChild(style);
    }

    window.remAddressSearch = function(input, onSelect) {
        if (!input || !window.google || !google.maps || input.getAttribute('data-rem-address-search')) {
            return;
        }
        input.setAttribute('data-rem-address-search', '1');
        addStyles();

        var service = 'new'; // new, legacy or none
        var failures = 0;
        var request = 0;
        var timer = null;
        var token = null;
        var items = [];
        var active = -1;
        var list = document.createElement('ul');

        list.id = 'rem-address-list-' + (++counter);
        list.className = 'rem-address-list';
        list.setAttribute('role', 'listbox');
        list.style.display = 'none';

        input.setAttribute('autocomplete', 'off');
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-controls', list.id);
        input.setAttribute('aria-expanded', 'false');

        function places() {
            return google.maps.places || {};
        }

        function getToken() {
            if (!token && places().AutocompleteSessionToken) {
                token = new (places().AutocompleteSessionToken)();
            }
            return token;
        }

        /* Each source resolves to [{ label, locate() }] and rejects when it is not available */
        function fromNew(text) {
            if (!places().AutocompleteSuggestion) {
                return Promise.reject(new Error('Places API (New) is not loaded'));
            }
            return places().AutocompleteSuggestion.fetchAutocompleteSuggestions({
                input: text,
                sessionToken: getToken()
            }).then(function(result) {
                return result.suggestions.filter(function(suggestion) {
                    return suggestion.placePrediction;
                }).map(function(suggestion) {
                    return {
                        label: suggestion.placePrediction.text.text,
                        locate: function() {
                            var place = suggestion.placePrediction.toPlace();
                            return place.fetchFields({ fields: ['location'] }).then(function() {
                                return place.location;
                            });
                        }
                    };
                });
            });
        }

        function fromLegacy(text) {
            return new Promise(function(resolve, reject) {
                if (!places().AutocompleteService) {
                    reject(new Error('Places API is not loaded'));
                    return;
                }
                new (places().AutocompleteService)().getPlacePredictions({
                    input: text,
                    sessionToken: getToken()
                }, function(predictions, status) {
                    if (status !== 'OK' && status !== 'ZERO_RESULTS') {
                        reject(new Error(status));
                        return;
                    }
                    resolve((predictions || []).map(function(prediction) {
                        return {
                            label: prediction.description,
                            locate: function() {
                                return legacyLocation(prediction.place_id);
                            }
                        };
                    }));
                });
            });
        }

        function legacyLocation(placeId) {
            var usedToken = token;
            return new Promise(function(resolve, reject) {
                new (places().PlacesService)(document.createElement('div')).getDetails({
                    placeId: placeId,
                    fields: ['geometry'],
                    sessionToken: usedToken
                }, function(place, status) {
                    if (status === 'OK' && place.geometry) {
                        resolve(place.geometry.location);
                    } else {
                        reject(new Error(status));
                    }
                });
            });
        }

        function geocode(text) {
            return new google.maps.Geocoder().geocode({ address: text }).then(function(response) {
                return response.results[0].geometry.location;
            });
        }

        function getSuggestions(text) {
            if (service === 'none') {
                return Promise.resolve([]);
            }
            if (service === 'legacy') {
                return fromLegacy(text).catch(function() {
                    return [];
                });
            }
            return fromNew(text).then(function(found) {
                failures = 0;
                return found;
            }).catch(function() {
                return fromLegacy(text).then(function(found) {
                    service = 'legacy';
                    return found;
                }).catch(function() {
                    // Neither service answers, so stop asking and rely on Enter
                    if (++failures >= 2) {
                        service = 'none';
                    }
                    return [];
                });
            });
        }

        function position() {
            var box = input.getBoundingClientRect();
            var parent = document.fullscreenElement || document.body;
            if (list.parentNode !== parent) {
                parent.appendChild(list);
            }
            list.style.width = box.width + 'px';
            list.style.left = '0px';
            list.style.top = '0px';
            // Measure from where the list really sits, so a positioned body does not shift it
            var origin = list.getBoundingClientRect();
            list.style.left = (box.left - origin.left) + 'px';
            list.style.top = (box.bottom - origin.top) + 'px';
        }

        function close() {
            list.style.display = 'none';
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
            active = -1;
        }

        function open() {
            list.style.display = 'block';
            position();
            input.setAttribute('aria-expanded', 'true');
        }

        function isOpen() {
            return list.style.display !== 'none';
        }

        function addRow(text, className) {
            var row = document.createElement('li');
            row.textContent = text;
            if (className) {
                row.className = className;
            }
            list.appendChild(row);
            return row;
        }

        function render(found) {
            items = found;
            active = -1;
            input.removeAttribute('aria-activedescendant');
            list.textContent = '';
            if (!items.length) {
                close();
                return;
            }
            items.forEach(function(item, index) {
                var row = addRow(item.label);
                row.id = list.id + '-' + index;
                row.setAttribute('role', 'option');
                row.setAttribute('aria-selected', 'false');
                // mousedown runs before the input loses focus
                row.addEventListener('mousedown', function(event) {
                    event.preventDefault();
                    choose(item);
                });
            });
            // Google asks for this credit when its results are shown in a custom list
            var credit = addRow('Google Maps', 'rem-address-credit');
            credit.setAttribute('translate', 'no');
            credit.setAttribute('role', 'presentation');
            open();
        }

        function showMessage(text) {
            items = [];
            list.textContent = '';
            addRow(text).setAttribute('role', 'status');
            open();
        }

        function highlight(index) {
            var rows = list.querySelectorAll('[role=option]');
            if (!rows.length) {
                return;
            }
            active = (index + rows.length) % rows.length;
            Array.prototype.forEach.call(rows, function(row, i) {
                row.setAttribute('aria-selected', i === active ? 'true' : 'false');
            });
            input.setAttribute('aria-activedescendant', rows[active].id);
        }

        function reset() {
            clearTimeout(timer);
            request++;
            items = [];
            close();
        }

        function finish(promise, label) {
            var current = request;
            promise.then(function(location) {
                if (current !== request) {
                    return;
                }
                token = null;
                input.value = label;
                onSelect(location, label);
            }).catch(function() {
                if (current === request) {
                    showMessage(vars.not_found || 'Address not found. Drag the pin to set the location.');
                }
            });
        }

        function choose(item) {
            reset();
            input.value = item.label;
            finish(item.locate().catch(function() {
                return geocode(item.label);
            }), item.label);
        }

        input.addEventListener('input', function() {
            var text = input.value.trim();
            clearTimeout(timer);
            request++;
            items = [];
            if (text.length < MIN_LENGTH) {
                close();
                return;
            }
            var current = request;
            timer = setTimeout(function() {
                getSuggestions(text).then(function(found) {
                    if (current === request) {
                        render(found);
                    }
                });
            }, DELAY);
        });

        input.addEventListener('keydown', function(event) {
            if (event.isComposing) {
                return;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (isOpen() && items.length) {
                    event.preventDefault();
                    if (event.key === 'ArrowDown') {
                        highlight(active + 1);
                    } else {
                        highlight(active < 0 ? -1 : active - 1);
                    }
                }
            } else if (event.key === 'Escape') {
                close();
            } else if (event.key === 'Enter') {
                var text = input.value.trim();
                if (!text) {
                    return;
                }
                // Search the map instead of submitting the form around it
                event.preventDefault();
                if (isOpen() && items.length) {
                    choose(items[active < 0 ? 0 : active]);
                } else {
                    reset();
                    finish(geocode(text), text);
                }
            }
        });

        input.addEventListener('blur', close);
        window.addEventListener('resize', function() {
            if (isOpen()) {
                position();
            }
        });
    };
})(window, document);
