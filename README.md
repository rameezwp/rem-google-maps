# Google Map Filters for Real Estate Manager
<p>Its an addon for <a href="https://wp-rem.com/">Real Estate Manager</a> that lets you display multiple properties on a large map and filter through search form to update the results on the map. You can also filter the properties on both the map and the list view at the same time.
</p>

<h2 id="item-description__quick-links">Quick Links</h2>
<ul>
	<li><a href="https://wp-rem.com/addons/rem-google-map-filters/">Documentation</a></li>
</ul>
<h2 id="item-description__changelog">Changelog</h2>


= 4.4 – 26 December 2026 =
- Important: The shared Google Maps API key was removed. Add your own key in Real Estate Manager > Settings > Maps Settings
- Feature Added: New address search, based on Places API (New). Keys with the older Places API keep working
- Feature Added: Administrators see a message on the map when the API key is missing
- Enhancement: Default radius changed from 10 to 300
- Bug Fixed: Default map location was in China instead of the USA

= 4.3 – 05 September 2026 =
- Feature Added: New "radius" and "radius_unit" attributes for the [rem_map_area] shortcode to set the default radius search value and unit

= 4.2 – 21 April 2026 =
- Feature Added: Support for Multi Select and Multi Checkboxes fields in search forms
- Bug Fixed: Filters are not working from query args

= 4.1 – 06 July 2025 =
- Bug Fixed: WordPress 6.7.0 Compatibility Issue

= 2.3 - 16 December 2019 =

* Bug Fixed: Number field as rang slider on search shortocde

= 2.2 - 18 April 2019 =

* Feature Added: Custom loading image, using loading_url attribute to the path to a .gif file
* Feature Added: Custom Map Style providing map_type atribute 
* Feature Added: Load map templates from theme (pasting them in the rem/styles/style{5}.php) 
* Bug Fixed: Clicking on the marker takes the map to some different location 

= 2.1 - 13 April 2019 =

* Feature Added: Location can be displayed by providing only address
* Feature Added: Auto center marker when clicked

= 2.0 - 3 March 2019 =

* Feature Added: Special Fields support
* Feature Added: order, tags, agent, and property id fields added in the form.
* Feature Added: Supported and tested with WP 5.1 

= 1.0 =

* Initial Release