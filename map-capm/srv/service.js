const cds = require('@sap/cds');
const axios = require('axios');
require('dotenv').config();

module.exports = cds.service.impl( async function () {

  const API_KEY = process.env.API_KEY;

  if (!API_KEY) {
  throw new Error("API_KEY is missing in environment");
 }

this.on('getlatitudeAndLongitude', async (req)=>{
     const cityname=req.data.cityname;
     if(!cityname){
      return req.error(400,"City is not available")
     }
     
     try {
      const geoResponse = await axios.get(
        'https://us1.locationiq.com/v1/search',
        {
          params: {
            key: API_KEY,
            q: cityname,
            format: 'json'
          }
        }
      );
    
      if (!geoResponse?.data || geoResponse.data.length === 0) {
        return req.error(404, "Latitude and Longitude not found");
      } 

      const latitude = parseFloat(geoResponse.data[0].lat);
      const longitude = parseFloat(geoResponse.data[0].lon);

      return{
        latitude,
        longitude
      }
     } catch (error) {
      console.error("ERROR:", error.message);
      return req.error(500, "External API Error");
    }

} )

  this.on('getLocationInDetail', async (req) => {

    const address = req.data.address;

    if (!address) {
      return req.error(400, "Address is required");
    }

    try {

      const geoResponse = await axios.get(
        'https://us1.locationiq.com/v1/search',
        {
          params: {
            key: API_KEY,
            q: address,
            format: 'json'
          }
        }
      );

      if (!geoResponse?.data || geoResponse.data.length === 0) {
        return req.error(404, "Latitude and Longitude not found");
      }


      const latitude = parseFloat(geoResponse.data[0].lat);
      const longitude = parseFloat(geoResponse.data[0].lon);


      
      const reverseResponse = await axios.get(
        'https://us1.locationiq.com/v1/reverse',
        {
          params: {
            key: API_KEY,
            lat: latitude,
            lon: longitude,
            format: 'json'
          }
        }
      );

      console.log(reverseResponse);
      
      if (!reverseResponse?.data) {
        return req.error(404, "Location not found");
      }

      const data = reverseResponse.data;
      // console.log(data);
      
      const addr = data.address || {};
      console.log(addr);
      
      let location = addr.road || addr.neighbourhood || "";
      let district = addr.suburb || addr.county || "";
      let city = addr.city || addr.town || addr.village || "";
      let state = addr.state || "";
      let pincode = addr.postcode || "";
      let country = addr.country || "";

      if (!city || !state || !pincode || !country) {
        location = location 
        district = district 
        city = city 
        state = state 
        pincode = pincode 
        country = country 
      }

      return {
        latitude,
        longitude,
        address: data.display_name || "",
        location,
        district,
        city,
        state,
        pincode,
        country
      };

    } catch (error) {
      console.error("ERROR:", error.message);
      return req.error(500, "External API Error");
    }

  });

  //  Lat/Lon → Address Details
  this.on('getAddressFromCoordinates', async (req) => {

    const { latitude, longitude } = req.data;

    if (!latitude || !longitude) {
      return req.error(400, "Latitude and Longitude are required");
    }

    try {

      const response = await axios.get(
        'https://us1.locationiq.com/v1/reverse',
        {
          params: {
            key: API_KEY,
            lat: latitude,
            lon: longitude,
            format: 'json'
          }
        }
      );

      if (!response?.data) {
        return req.error(404, "Location not found");
      }

      const data = response.data;
      const addr = data.address || {};

      let location = addr.road 
      let district = addr.suburb 
      let city = addr.city || addr.town || addr.village || "";
      let state = addr.state || "";
      let pincode = addr.postcode || "";
      let country = addr.country || "";

     
      if (!city || !state || !pincode || !country) {

        const addresss = data.display_name || "";
        const arr = addresss.split(",");
        const cleaned = arr.map(s => s.trim());

        location = location 
        district = district 
        city = city
        state = state 
        pincode = pincode 
        country = country
      }

      return {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        address: data.display_name || "",
        location,
        district,
        city,
        state,
        pincode,
        country
      };

    } catch (error) {
      console.error("ERROR:", error.message);
      return req.error(500, "Reverse API Error");
    }

  });

  this.on('getDistricts', async(req)=>{
      const stateName = req.data.state;
 
    if (!stateName) {
      return [{ name: "Please provide state name" }];
    }
 
    try {
 
      const response = await axios.post(
        "https://countriesnow.space/api/v0.1/countries/state/cities",
        {
          country: "India",
          state: stateName
        }
      );
 
      const districts = response.data.data.map(name => ({
        name: name
      }));
 
      return districts;
 
    } catch (error) {
      console.error("API ERROR:", error.message);
      return [{ name: "Error fetching data" }];
    }
 
  });
  
  this.on('getCitiesByDistrict', async (req) => {
    const district = req.data.district;
    if (!district) return req.error(400, "District name is required");
  
    try {
      const response = await axios.get(
        `https://api.postalpincode.in/postoffice/${district}`
      );
  
      if (!response.data || response.data[0].Status === "Error") {
        return req.error(404, `No cities found for district "${district}"`);
      }
  
      const seen = new Set();
      return response.data[0].PostOffice
        .filter(po => {
          if (!seen.has(po.Name)) {
            seen.add(po.Name);
            return true;
          }
          return false;
        })
        .map(po => ({
          name: po.Name,
          pincode: po.Pincode
        }));
  
    } catch (error) {
      console.error("API ERROR:", error.message);
      return req.error(500, "External API Error");
    }
  });
  
          

});