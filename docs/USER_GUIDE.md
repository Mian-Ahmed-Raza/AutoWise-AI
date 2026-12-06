# Using AutoWise AI

AutoWise AI estimates what a used car might be listed for in the PakWheels dataset it was trained on. It does not browse a live showroom and it does not know the condition of a specific car.

## Overview

The home page shows how many listings were kept for analysis, how many manufacturers and models appear, and the median listing price. Charts use that same analysis set.

## Estimate a price

Open AI Valuation. Choose the manufacturer first; the model list depends on it. Year, engine, mileage, and city are required.

The large number is the model estimate in PKR. The band underneath is that estimate plus and minus the model’s average error on its test set. A downloadable PDF repeats those figures and states the limitation.

Each successful estimate is saved in this browser. If MySQL is configured, it is also saved for this browser’s anonymous session.

## Explore

Explore lists dataset rows one page at a time. Filters cover manufacturer, model, city, year, fuel, and sort order. The picture on a card is a generic drawing, not a photograph of that car.

Open a card for every stored attribute. From there you can estimate a value, save the car, or send it to comparison.

## Compare

Enter two or three vehicles, or send them from Explore or My Garage. The table shows the model estimate and the median listed price for that model in the dataset. It does not declare a winner.

## Market

Charts compare manufacturers, years, mileage, and engine size. The amber line on the year chart is the mean. The green line is the median. Older and newer groups are different cars, not one car followed over time.

## Garage, history, reports, settings

My Garage and Reports stay in this browser. Clearing site data removes them.

Valuation History prefers MySQL when the API can read it. Otherwise it shows the browser copy.

Settings changes whether prices are written in full or shortened to lakhs and crores. It also clears the browser copies.
